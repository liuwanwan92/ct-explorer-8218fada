import { DetailsBox } from 'components/measurement/DetailsBox'
import FormattedMarkdown from 'components/FormattedMarkdown'
import { MdInfoOutline } from 'react-icons/md'
import { FormattedMessage } from 'react-intl'

type SectionId = 'Overview' | 'Filters' | 'Charts' | 'Sharing' | 'Difference'

export type PageKey =
  | 'Landing'
  | 'Search'
  | 'MAT'
  | 'Country'
  | 'Network'
  | 'Domain'
  | 'Thematic'
  | 'Findings'
  | 'FindingDetail'
  | 'Measurement'
  | 'Countries'
  | 'Networks'
  | 'Domains'

interface DataGuidePanelProps {
  /** Page type identifier — determines which DataGuide.{pageKey}.* keys are rendered */
  pageKey: PageKey

  /** Override which sections to show. Defaults to all five. */
  sections?: SectionId[]

  /** DataGuide.Common.* concept keys to show in a "Key Concepts" sub-section */
  concepts?: string[]

  /** Whether the panel starts collapsed. Default: true */
  defaultCollapsed?: boolean

  /** Optional className override (passed to DetailsBox via twMerge) */
  className?: string
}

const ALL_SECTIONS: SectionId[] = [
  'Overview',
  'Filters',
  'Charts',
  'Sharing',
  'Difference',
]

const panelTitle = (
  <div className="flex items-center" data-testid="dataguide-panel-title">
    <MdInfoOutline size={22} />
    <div className="mx-1">
      <FormattedMessage id="DataGuide.Panel.Title" />
    </div>
  </div>
)

export default function DataGuidePanel({
  pageKey,
  sections = ALL_SECTIONS,
  concepts = [],
  defaultCollapsed = true,
  className,
}: DataGuidePanelProps) {
  return (
    <DetailsBox
      title={panelTitle}
      collapsed={defaultCollapsed}
      className={className}
    >
      {sections.map((section) => (
        <div
          key={section}
          className="mb-6"
          data-testid={`dataguide-section-${section.toLowerCase()}`}
        >
          <FormattedMarkdown id={`DataGuide.${pageKey}.${section}`} />
        </div>
      ))}

      {concepts.length > 0 && (
        <div data-testid="dataguide-concepts">
          <h3 className="mt-4 mb-2">
            <FormattedMessage id="DataGuide.Section.KeyConcepts" />
          </h3>
          {concepts.map((concept) => (
            <div
              key={concept}
              className="mb-4"
              data-testid={`dataguide-concept-${concept.toLowerCase()}`}
            >
              <FormattedMarkdown id={`DataGuide.Common.${concept}`} />
            </div>
          ))}
        </div>
      )}
    </DetailsBox>
  )
}
