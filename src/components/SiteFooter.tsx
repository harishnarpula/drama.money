type FooterLink = {
  label: string
  href: string
}

const footerEcosystemLinks: FooterLink[] = [
  { label: 'ASKOXY.AI', href: 'https://www.askoxy.ai/' },
  { label: 'BLOGS', href: 'https://www.askoxy.ai/myblogs' },
  { label: 'JOBS', href: 'https://www.askoxy.ai/viewjobdetails/default/ALL' },
  { label: 'RADHAI', href: 'https://www.askoxy.ai/radhAI' },
  { label: 'OXYNEWS', href: 'https://www.askoxy.ai/oxynews' },
  { label: 'OXYJOURNEYS', href: 'https://www.oxyjourneys.com/' },
  { label: 'BUY GOLD & SILVER', href: 'https://www.oxygold.ai/' },
  { label: 'LENDER', href: 'https://www.user.oxyloans.com/register' },
  { label: 'BORROWER', href: 'https://www.user.oxyloans.com/borrower_register' },
  { label: 'OXYBRICKS', href: 'https://www.oxybricks.world/interact/register/' },
  { label: 'STUDY ABROAD', href: 'https://www.askoxy.ai/studyabroad' },
  { label: 'BHARATH AI STORE', href: 'https://www.askoxy.ai/bharath-aistore' },
  { label: 'OXYGLOBAL.TECH', href: 'https://www.oxyglobal.tech/' },
  { label: 'OXYCHAIN', href: 'http://bmv.money:2750/' },
  { label: 'OXYFINSERV', href: 'https://www.oxyfinserv.com/' },
  { label: 'OXYLOANS', href: 'https://oxyloans.com/' },
]

export default function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.12] bg-[#24372C] py-8 text-white">
      <div className="mx-auto w-full max-w-[1440px] space-y-5 px-4 text-center sm:px-6 lg:px-8 2xl:px-10">
        <nav aria-label="OXY Ecosystem and Platform Links">
          <ul className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:gap-x-5">
            {footerEcosystemLinks.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-[11px]! font-medium! leading-5 text-white/[0.76]! transition-colors duration-150 hover:text-white! sm:text-xs!"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <p className="text-[11px] font-medium leading-5 text-white/[0.72]">
          © {new Date().getFullYear()} Drama.Money. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
