import Head from 'next/head'
import { useIntl } from 'react-intl'
import { FormattedMarkdownBase } from 'components/FormattedMarkdown'
import { StickySubMenuUpdated } from 'components/SharedStyledComponents'
import doc from 'data/reading-the-data.json'

type MenuItem = { id: string; label: string }
type Doc = { title: string; subtitle: string; menu: MenuItem[]; markdown: string }

// The page content is generated from scripts/docs-spec.cjs into data/reading-the-data.json by
// `yarn script:gen-docs`. It is served as a static page; getStaticProps just hands the artifact
// to the component so the data flow is explicit.
export const getStaticProps = async () => ({ props: { doc: doc as Doc } })

const ReadingTheData = ({ doc }: { doc: Doc }) => {
  const intl = useIntl()
  return (
    <>
      <Head>
        <title>{`${doc.title} | ${intl.formatMessage({ id: 'General.OoniExplorer' })}`}</title>
        <meta name="description" content={doc.subtitle} />
      </Head>
      <div className="container">
        <StickySubMenuUpdated
          topClass="top-[62px]"
          title={doc.title}
          menu={doc.menu.map((m) => (
            <a key={m.id} href={`#${m.id}`} className="hover:underline">
              {m.label}
            </a>
          ))}
        />
        <p className="text-gray-600 mb-6">{doc.subtitle}</p>
        <div className="prose max-w-none my-4 text-sm leading-relaxed">
          <FormattedMarkdownBase>{doc.markdown}</FormattedMarkdownBase>
        </div>
      </div>
    </>
  )
}

export default ReadingTheData
