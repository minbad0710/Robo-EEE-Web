import { faqs } from '../../data/site'

const EMAIL = /([\w.+-]+@[\w-]+\.[\w.-]*\w)/

// Answer text with every email address turned into a link that opens a new email to it
const withEmailLinks = (text: string) =>
  text.split(EMAIL).map((part, index) =>
    index % 2 === 1 ? (
      <a key={index} href={`mailto:${part}`} className="faq-email">
        {part}
      </a>
    ) : (
      part
    ),
  )

export default function Faq() {
  return (
    <section>
      <div className="page-container grid gap-[32px] py-[64px] md:py-[88px] lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-[64px]">
        <div>
          <p className="eyebrow eyebrow--accent">Common Questions</p>
          <h2 className="display-heading mt-[12px] text-h2 leading-[1.15]">Frequently Asked Questions</h2>
          <p className="mt-[16px] max-w-[360px] text-sm leading-relaxed text-body">
            New to Team Robo? Here is what students usually ask before applying.
          </p>
        </div>

        <div className="border-t border-line">
          {faqs.map((faq) => (
            <details key={faq.question} className="faq-item">
              <summary>
                <h3 className="display-heading text-[0.9375rem] leading-[1.35] transition-colors md:text-[1rem]">
                  {faq.question}
                </h3>
                <span className="faq-item__icon" aria-hidden="true" />
              </summary>
              <div className="flex max-w-[640px] flex-col gap-[10px] pr-[44px] pb-[20px] text-sm leading-relaxed text-body">
                <p>{withEmailLinks(faq.answer)}</p>
                {faq.list &&
                  (faq.numbered ? (
                    <ol className="flex list-decimal flex-col gap-[6px] pl-[20px] marker:font-[600] marker:text-body">
                      {faq.list.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ol>
                  ) : (
                    <ul className="list-disc pl-[20px] marker:text-primary-dark">
                      {faq.list.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ))}
                {faq.note && <p>{withEmailLinks(faq.note)}</p>}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
