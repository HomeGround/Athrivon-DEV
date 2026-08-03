"use client";

const navItems = [
  { label: "Home", href: "#" },
  { label: "How We Work", href: "#how-it-works" },
  { label: "Why Us", href: "#why-us" },
  { label: "Explore Sports", href: "#explore-sports" },
];

export function Header() {
  return (
    <header className="fixed left-1/2 top-0 z-20 -translate-x-1/2">
      <nav className="flex items-center gap-3 rounded-b-2xl bg-black px-4 py-2 sm:gap-6 md:gap-12 md:rounded-b-3xl md:px-8 lg:gap-14">
        {navItems.map((item) => (
          <a
            key={item.label}
            href={item.href}
            className="text-[10px] transition-colors sm:text-xs md:text-sm"
            style={{ color: "rgba(225, 224, 204, 0.8)" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#E1E0CC")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(225, 224, 204, 0.8)")}
          >
            {item.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
