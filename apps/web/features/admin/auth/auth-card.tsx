import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** Centered card used by every pre-login admin screen. */
export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="mb-4 text-center font-heading text-2xl font-semibold tracking-wide">
        Athrivon <span className="text-muted-foreground">Admin</span>
      </p>
      <Card className="rounded-3xl p-8">
        <CardHeader className="px-0 text-center">
          <CardTitle className="text-2xl font-semibold">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent className="px-0">{children}</CardContent>
      </Card>
    </div>
  );
}
