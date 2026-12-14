/**
 * Terminal commands for managing admins. Run inside the api container:
 *
 *   docker compose exec api node apps/api/dist/cli/admin-cli.js <command> [options]
 *
 * or from apps/api after a build:  npm run admin -- <command> [options]
 *
 *   create-root --email you@example.com --name "Your Name" [--password ...]
 *       Creates the very first admin. Only works while no root admin exists.
 *       The password is asked for (hidden) unless ADMIN_PASSWORD is set; it is
 *       best not to pass --password, since it ends up in shell history.
 *   list
 *       Shows every admin.
 *   reset-mfa --email someone@example.com
 *       Removes their authenticator app so they can set up a new one at next sign-in.
 *   remove --email someone@example.com [--yes]
 *       Deactivates an admin. The root admin can ONLY be removed here: it also
 *       needs --confirm-root-removal, and frees the root slot for create-root.
 */
import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline";
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { requestContext } from "../common/request-context";
import { AuthEventService } from "../logging/auth-event.service";
import { LoggingModule } from "../logging/logging.module";
import { PrismaModule } from "../prisma/prisma.module";
import { PrismaService } from "../prisma/prisma.service";
import { SupabaseModule } from "../supabase/supabase.module";
import { SupabaseService } from "../supabase/supabase.service";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    LoggingModule,
    SupabaseModule,
  ],
})
class CliModule {}

const MIN_PASSWORD_LENGTH = 12;

function parseArgs(argv: string[]): {
  command?: string;
  flags: Record<string, string | true>;
} {
  const [command, ...rest] = argv;
  const flags: Record<string, string | true> = {};
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (!arg.startsWith("--")) continue;
    const next = rest[i + 1];
    if (next === undefined || next.startsWith("--")) flags[arg.slice(2)] = true;
    else {
      flags[arg.slice(2)] = next;
      i++;
    }
  }
  return { command, flags };
}

function fail(message: string): never {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

function requireString(
  flags: Record<string, string | true>,
  name: string,
): string {
  const value = flags[name];
  if (typeof value !== "string" || !value.trim()) fail(`Missing --${name}`);
  return value.trim();
}

/** Reads a line without echoing it (for passwords). */
function promptHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    // Mute everything the readline interface would echo after the question.
    const rlAny = rl as unknown as { _writeToOutput: (text: string) => void };
    let muted = false;
    rlAny._writeToOutput = (text: string) => {
      if (!muted) process.stdout.write(text);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
    muted = true;
  });
}

async function readPassword(): Promise<string> {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  if (!process.stdin.isTTY) {
    fail(
      "No terminal to ask for a password — run with -it, or set ADMIN_PASSWORD.",
    );
  }
  const first = await promptHidden("Password: ");
  const second = await promptHidden("Repeat password: ");
  if (first !== second) fail("The passwords don't match.");
  return first;
}

async function main() {
  const { command, flags } = parseArgs(process.argv.slice(2));
  if (
    !command ||
    !["create-root", "list", "reset-mfa", "remove"].includes(command)
  ) {
    console.log(
      "Usage: admin-cli <create-root|list|reset-mfa|remove> [options]\nSee the comment at the top of apps/api/src/cli/admin-cli.ts.",
    );
    process.exit(command ? 1 : 0);
  }

  const app = await NestFactory.createApplicationContext(CliModule, {
    logger: ["error", "warn"],
  });
  const prisma = app.get(PrismaService);
  const supabase = app.get(SupabaseService);
  const events = app.get(AuthEventService);

  // Changes made here show up in the audit log as made from the terminal (no
  // request, no actor) with a request id that says so.
  await requestContext.run({ requestId: `cli-${randomUUID()}` }, async () => {
    if (command === "list") {
      const admins = await prisma.user.findMany({
        where: { role: "ADMIN" },
        orderBy: { createdAt: "asc" },
      });
      if (admins.length === 0)
        console.log("No admins yet. Create one with: create-root");
      for (const a of admins) {
        const tags = [
          a.isRootAdmin ? "ROOT" : null,
          a.deactivatedAt ? "removed" : null,
        ].filter(Boolean);
        console.log(
          `${a.email.padEnd(40)} ${a.fullName.padEnd(28)} ${tags.join(" ")}`,
        );
      }
      return;
    }

    if (command === "create-root") {
      const email = requireString(flags, "email").toLowerCase();
      const fullName = requireString(flags, "name");
      if (await prisma.user.findFirst({ where: { isRootAdmin: true } })) {
        fail(
          "A root admin already exists. Use the admin page to invite more admins.",
        );
      }
      if (
        await prisma.user.findFirst({
          where: { email: { equals: email, mode: "insensitive" } },
        })
      ) {
        fail(`An account with ${email} already exists.`);
      }
      const password =
        typeof flags.password === "string"
          ? flags.password
          : await readPassword();
      if (password.length < MIN_PASSWORD_LENGTH) {
        fail(
          `The password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
        );
      }

      const authUser = await supabase.createAuthUser({
        email,
        password,
        fullName,
      });
      try {
        const user = await prisma.user.create({
          data: {
            supabaseId: authUser.id,
            email,
            fullName,
            role: "ADMIN",
            isRootAdmin: true,
          },
        });
        await events.record({
          event: "admin.root.created",
          userId: user.id,
          email,
          details: { via: "terminal" },
        });
      } catch (error) {
        await supabase.deleteAuthUser(authUser.id).catch(() => undefined);
        throw error;
      }
      console.log(`\n✔ Root admin created: ${email}`);
      console.log(
        "  Sign in on the admin site, then set up your authenticator app (required).\n",
      );
      return;
    }

    const email = requireString(flags, "email").toLowerCase();
    const target = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" }, role: "ADMIN" },
    });
    if (!target) fail(`No admin with the email ${email}.`);

    if (command === "reset-mfa") {
      const removed = await supabase.resetMfaFactors(target.supabaseId);
      await events.record({
        event: "admin.mfa.reset",
        userId: target.id,
        email: target.email,
        details: { via: "terminal", factorsRemoved: removed },
      });
      console.log(
        `\n✔ Removed ${removed} authenticator factor(s) for ${email}.`,
      );
      console.log(
        "  They'll be asked to set up a new authenticator at next sign-in.\n",
      );
      return;
    }

    // remove
    if (target.deactivatedAt) fail(`${email} was already removed.`);
    if (target.isRootAdmin && !flags["confirm-root-removal"]) {
      fail(
        `${email} is the ROOT admin. Removing them is only possible here, and needs --confirm-root-removal.`,
      );
    }
    if (!flags.yes && process.stdin.isTTY) {
      const rl = createInterface({
        input: process.stdin,
        output: process.stdout,
      });
      const answer = await new Promise<string>((resolve) =>
        rl.question(
          `Remove ${email}${target.isRootAdmin ? " (ROOT admin)" : ""}? Type "yes": `,
          resolve,
        ),
      );
      rl.close();
      if (answer.trim().toLowerCase() !== "yes") fail("Cancelled.");
    }

    // set_config(..., true) lasts for this transaction only: it lifts the
    // database's protection of the root admin row for exactly this change.
    await prisma.runInTransaction(async (tx) => {
      await tx.$executeRaw`select set_config('app.allow_root_change', 'on', true)`;
      await tx.user.update({
        where: { id: target.id },
        data: { deactivatedAt: new Date(), isRootAdmin: false },
      });
    });
    await supabase
      .setBanned(target.supabaseId, true)
      .catch((error: unknown) =>
        console.warn(
          `! Could not ban ${email} in Supabase: ${error instanceof Error ? error.message : error}`,
        ),
      );
    await events.record({
      event: target.isRootAdmin ? "admin.root.removed" : "admin.removed",
      email: target.email,
      userId: target.id,
      details: { via: "terminal" },
    });
    console.log(
      `\n✔ ${email} removed.${target.isRootAdmin ? " The root slot is free — run create-root to create a new first admin." : ""}\n`,
    );
  });

  await app.close();
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);
