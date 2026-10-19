'use client';
import type { ComponentProps, ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface FooterLink {
	title: string;
	href: string;
}

interface FooterSection {
	label: string;
	links: FooterLink[];
}

// PRE-LAUNCH: "Find a Coach" removed from Platform — the Elite Coaches
// directory isn't ready to promote yet. See PRE_LAUNCH_CHANGES.md.
const footerLinks: FooterSection[] = [
	{
		label: 'Platform',
		links: [
			{ title: 'Program Enquiry', href: '/enquiry' },
		],
	},
	{
		label: 'Partners',
		links: [
			{ title: 'Register as a Coach', href: '/sign-up?role=coach' },
			{ title: 'Register Facility', href: '/sign-up?role=venue' },
		],
	},
];

// PRE-LAUNCH: Privacy Policy/Terms of Service removed — both were already
// dead "#" links with no real page behind them. See PRE_LAUNCH_CHANGES.md.
const legalLinks: FooterLink[] = [
	{ title: 'About Us', href: '/about' },
];

export function Footer() {
	return (
		<footer className="md:rounded-t-6xl relative w-full max-w-6xl xl:max-w-[1400px] 2xl:max-w-[1650px] mx-auto flex flex-col items-center justify-center rounded-t-4xl border-t bg-[radial-gradient(35%_128px_at_50%_0%,theme(backgroundColor.white/8%),transparent)] px-6 py-12 lg:py-16">
			<div className="bg-foreground/20 absolute top-0 right-1/2 left-1/2 h-px w-1/3 -translate-x-1/2 -translate-y-1/2 rounded-full blur" />

			<div className="grid w-full gap-8 xl:grid-cols-3 xl:gap-8">
				<AnimatedContainer className="space-y-4">
					<div className="flex items-center gap-2">
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img src="/logo.svg" alt="Athrivon" className="size-8" />
						<span className="text-base font-semibold tracking-wide text-[#1944F1]">
							ATHRIVON
						</span>
					</div>
					<p className="text-muted-foreground mt-8 max-w-xs text-base md:mt-0">
						Your Complete Sports Journey.
					</p>
					<a
						href="/download"
						className="group relative mt-2 inline-flex items-center gap-2.5 overflow-hidden rounded-full bg-[#1944F1] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#1944F1]/30 transition-all duration-300 hover:scale-105 hover:shadow-xl hover:shadow-[#1944F1]/50"
					>
						<MobilePhoneIcon className="relative z-10 size-5" />
						<span className="relative z-10">Download the App</span>
						<div className="absolute inset-0 -translate-x-[200%] bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-[200%]" />
					</a>
				</AnimatedContainer>

				<div className="mt-10 grid grid-cols-2 gap-8 md:grid-cols-3 xl:col-span-2 xl:mt-0">
					{footerLinks.map((section, index) => (
						<AnimatedContainer key={section.label} delay={0.1 + index * 0.1}>
							<div className="mb-10 md:mb-0">
								<h3 className="text-sm font-medium">{section.label}</h3>
								<ul className="text-muted-foreground mt-4 space-y-2 text-base">
									{section.links.map((link) => (
										<li key={link.title}>
											<a
												href={link.href}
												className="hover:text-foreground inline-flex items-center transition-all duration-300"
											>
												{link.title}
											</a>
										</li>
									))}
								</ul>
							</div>
						</AnimatedContainer>
					))}
				</div>
			</div>

			<AnimatedContainer
				delay={0.1 + footerLinks.length * 0.1}
				className="mt-12 flex w-full flex-col items-center justify-between gap-4 border-t pt-8 sm:flex-row"
			>
				<p className="text-muted-foreground text-base">
					© {new Date().getFullYear()} Athrivon. All rights reserved.
				</p>
				<ul className="text-muted-foreground flex items-center gap-6 text-base">
					{legalLinks.map((link) => (
						<li key={link.title}>
							<a
								href={link.href}
								className="hover:text-foreground transition-colors duration-300"
							>
								{link.title}
							</a>
						</li>
					))}
				</ul>
			</AnimatedContainer>
		</footer>
	);
}

type ViewAnimationProps = {
	delay?: number;
	className?: ComponentProps<typeof motion.div>['className'];
	children: ReactNode;
};

/** A device mockup — outline plus a small app-icon grid on the screen —
 * with a camera cutout and home indicator, rather than a flat silhouette. */
function MobilePhoneIcon(props: ComponentProps<'svg'>) {
	return (
		<svg viewBox="0 0 24 24" fill="none" {...props}>
			<rect x="6" y="1.5" width="12" height="21" rx="2.75" stroke="currentColor" strokeWidth="1.5" />
			<circle cx="12" cy="4.4" r="0.7" fill="currentColor" />
			<rect x="9.75" y="19" width="4.5" height="1.1" rx="0.55" fill="currentColor" />
		</svg>
	);
}

function AnimatedContainer({ className, delay = 0.1, children }: ViewAnimationProps) {
	const shouldReduceMotion = useReducedMotion();

	if (shouldReduceMotion) {
		return children;
	}

	return (
		<motion.div
			initial={{ filter: 'blur(4px)', translateY: -8, opacity: 0 }}
			whileInView={{ filter: 'blur(0px)', translateY: 0, opacity: 1 }}
			viewport={{ once: true }}
			transition={{ delay, duration: 0.8 }}
			className={className}
		>
			{children}
		</motion.div>
	);
}
