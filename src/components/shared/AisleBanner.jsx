/**
 * The top of an aisle that is not the front page.
 *
 * A tinted band with the aisle's name and one sentence about it, and whatever
 * the aisle needs to start a search sitting inside the band: the filters for
 * property, nothing for services. The same band as the front page's hero but a
 * third of the height, because somebody who chose an aisle has already told us
 * what they want and the listings are what they came for.
 */
const AisleBanner = ({ title, body, action = null, children = null }) => (
  <section className="border-b border-line bg-accent-tint">
    <div className="shell py-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="font-display text-3xl leading-tight font-extrabold tracking-[-0.03em] text-ink sm:text-4xl">
            {title}
          </h1>
          {body && <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed text-muted">{body}</p>}
        </div>
        {action}
      </div>

      {children && <div className="mt-6">{children}</div>}
    </div>
  </section>
)

export default AisleBanner
