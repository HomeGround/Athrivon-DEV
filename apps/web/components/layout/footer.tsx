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

const footerLinks: FooterSection[] = [
	{
		label: 'Sports',
		links: [
			{ title: 'Tennis', href: '#' },
			{ title: 'Basketball', href: '#' },
			{ title: 'Swimming', href: '#' },
			{ title: 'View All Sports', href: '#' },
		],
	},
	{
		label: 'Platform',
		links: [
			{ title: 'Find a Coach', href: '#' },
			{ title: 'Locations', href: '#' },
			{ title: 'Training Programs', href: '#' },
			{ title: 'Program Enquiry', href: '#' },
		],
	},
	{
		label: 'Partners',
		links: [
			{ title: 'Become a Coach', href: '#' },
			{ title: 'Register Facility', href: '#' },
		],
	},
];

const legalLinks: FooterLink[] = [
	{ title: 'Privacy Policy', href: '#' },
	{ title: 'Terms of Service', href: '#' },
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
						Your Complete Sports Journey. Discover facilities, train with
						elite coaches, and elevate your game.
					</p>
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
