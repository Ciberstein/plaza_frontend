import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

/**
 * Top-level categories as a row to flick through.
 *
 * A scroll-snap rail rather than a wrapped grid: a marketplace has as many
 * categories as it has sellers' imaginations, and a row that wraps onto four
 * lines pushes the merchandise off the first screen.
 */
const CategoryRail = ({ categories }) => {
  const { t } = useTranslation()
  if (!categories.length) return null

  return (
    <nav aria-label={t('Home.Categories.Label')} className="border-b border-line bg-surface">
      <ul className="shell flex snap-x scroll-px-4 gap-2 overflow-x-auto md:scroll-px-6 py-3.5 [&::-webkit-scrollbar]:hidden">
        {categories.map(category => (
          <li key={category.slug} className="snap-start">
            <Link
              to={`/c/${category.slug}`}
              className="block rounded-full border border-line-strong px-4 py-2 text-sm font-medium whitespace-nowrap text-ink transition-colors hover:border-accent hover:bg-accent-tint hover:text-accent"
            >
              {category.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}


export default CategoryRail
