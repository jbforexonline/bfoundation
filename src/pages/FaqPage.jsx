import { useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import PageHero from '../components/PageHero';
import './FaqPage.scss';

const FAQ = [
  {
    section: 'About BFOUNDATION.RW',
    items: [
      ['What is BFOUNDATION.RW?', 'BFOUNDATION.RW is a digital recognition platform created to recognize creators, innovators, public personalities and other talents while building a community around recognition, competition and positive social impact.'],
      ['What is the purpose of BFOUNDATION.RW?', 'The platform recognizes talent, celebrates different categories of achievement, connects creators with their supporters and creates opportunities for positive community impact.'],
      ['Is BFOUNDATION.RW only for celebrities?', 'No. The platform can recognize established celebrities as well as emerging, less-recognized and community-based talents, depending on the category and competition rules.'],
      ['Is BFOUNDATION.RW a charity foundation?', 'BFOUNDATION.RW is a digital recognition platform with a foundation and give-back component. It aims to recognize talent, increase opportunities and visibility for women, and encourage positive community impact. Eligible winners may voluntarily donate their prize to an approved charitable purpose under the official rules.'],
    ],
  },
  {
    section: 'Awards & Categories',
    items: [
      ['How many categories are available?', 'BFOUNDATION.RW plans to launch its first year with 12 award categories. The platform may expand to 24 or more categories as it grows and introduces additional competitions.'],
      ['Does BFOUNDATION.RW support women?', "Yes. Supporting and increasing the visibility of women is an important part of BFOUNDATION.RW's mission. The first-year categories will include dedicated recognition for women as well as categories open to all eligible creators."],
      ['Which categories specifically recognize women?', "Planned women-focused categories include Best Rwandan Actress and Best Rwandan Woman Journalist. These categories are dedicated to recognizing women's achievements."],
      ['Are Best Family Content Creator and Best Vlogger women-only categories?', 'No. These categories are open to eligible creators of any gender. BFOUNDATION.RW intends to give women creators strong visibility and encouragement within these areas.'],
      ['How long does a normal category run?', 'A standard category is designed to run for approximately one month, allowing a winner to be announced before the next monthly category.'],
      ['How are contestants selected?', 'Contestants may be invited by the BFOUNDATION team, accepted through an application process, or selected through an approved community nomination process.'],
      ['Can I suggest a contestant who is missing?', 'Yes. The Community Nomination feature allows fans to suggest a creator or public personality for consideration.'],
      ['Does a nomination automatically make someone a contestant?', 'No. Nominations are subject to review and approval before a person becomes an official contestant.'],
    ],
  },
  {
    section: 'Voting',
    items: [
      ['How much does one paid vote cost?', 'One paid vote costs 2,000 RWF unless the official rules for a particular competition state otherwise.'],
      ['Do I need an account to vote?', 'Yes. Users should sign in or create an account before voting so the platform can securely record voting activity and provide voting history.'],
      ['Can I buy multiple votes?', 'Yes. Supporters can select the number of votes they want to purchase and continue to payment.'],
      ['Can a contestant receive a reward for reaching 1,000 votes?', 'Every eligible, approved contestant who reaches 1,000 verified paid votes receives a 1,000,000 RWF appreciation payment, subject to verification and the official competition rules.'],
      ['How does the 1,000-vote appreciation payment relate to the vote price?', 'At the standard price of 2,000 RWF per paid vote, 1,000 paid votes generate 2,000,000 RWF in gross voting revenue. The eligible contestant receives a 1,000,000 RWF appreciation payment. Payment fees, taxes and operating costs may also apply.'],
      ['Will exact vote numbers be shown?', 'The planned public interface can show voting levels and progress graphics rather than exact vote totals. The final display rules will be controlled by BFOUNDATION.RW.'],
      ['Why are exact vote numbers not displayed?', "Using progress levels can create an engaging competition experience while keeping exact internal vote totals within the platform's official records."],
      ['Can I vote for different contestants?', 'Yes, where the competition rules allow it. Each vote must follow the rules of the relevant competition.'],
      ['Can I cancel a completed vote?', 'Votes are intended to be final after successful processing. Review the contestant and vote quantity carefully before payment.'],
    ],
  },
  {
    section: 'Free Community / WhatsApp Voting',
    items: [
      ['What are free community votes?', 'BFOUNDATION.RW may provide free voting opportunities through an official WhatsApp channel or other approved community channels.'],
      ['Are free votes the same as paid votes?', 'No. Free community votes are separate from paid platform votes and may be subject to a different calculation under the published rules.'],
      ['Can contestants promote free voting?', 'Yes. Contestants can direct supporters to the official community channel when the feature is available.'],
      ['Can free votes affect the final result?', 'If a competition includes free community votes, the official rules will explain how those votes are counted or converted.'],
    ],
  },
  {
    section: 'Community Nomination',
    items: [
      ['What is Community Nomination?', 'It allows fans to suggest a creator, celebrity, talent or other eligible person who they believe should be considered for a category.'],
      ['Who can submit a nomination?', 'A registered user or eligible visitor can submit a nomination when nominations are open.'],
      ['What information may be requested?', "The form may request the nominee's name, photo, social-media profiles and a short explanation of why the nominee should be considered."],
      ['Why might a nomination not appear?', 'Every nomination may go through a review process. BFOUNDATION.RW may reject, hold or request additional information before publication.'],
    ],
  },
  {
    section: 'Contestants',
    items: [
      ['How does someone become an official contestant?', "A person may become an official contestant after invitation, application and approval, or selection through the platform's nomination and review process."],
      ['Can contestants see their activity?', 'The contestant portal is planned to provide relevant competition activity, voting progress, profile information and permitted statistics.'],
      ['Can contestants see other contestants?', 'The portal can provide permitted comparison information such as public ranking or competition level while protecting information that is not intended for public display.'],
      ['Can contestants ask supporters to vote?', 'Yes. Contestants can promote their official BFOUNDATION.RW voting page through permitted social and communication channels.'],
    ],
  },
  {
    section: 'Prizes & Recognition',
    items: [
      ['What are the standard prizes?', 'The current standard structure awards the top three: 1st place — 4,000,000 RWF; 2nd place — 3,000,000 RWF; 3rd place — 2,000,000 RWF.'],
      ['How long does a standard competition last?', 'A standard category is designed to run for approximately one month.'],
      ['What is the Ultimate Fan Challenge?', 'Fan Battle is a special three-month competition between two people. It can feature major fan debates, rivalries or high-interest comparisons, with supporters voting for their preferred participant.'],
      ['What is the Ultimate Fan Challenge prize?', 'The Fan Battle winner receives 5,000,000 RWF and the runner-up receives 2,000,000 RWF, subject to the official competition rules.'],
      ['Does every contestant receive prize money?', 'No. Prize money is reserved for the announced winning positions. Participation recognition such as a certificate may be provided according to the competition rules.'],
    ],
  },
  {
    section: 'Charity & Give-Back',
    items: [
      ['Can a winner donate their prize to charity?', 'Yes. BFOUNDATION.RW can provide a process for an eligible winner who chooses to contribute their prize toward an approved charitable purpose.'],
      ['Does BFOUNDATION add money when a winner chooses charity?', 'Yes. If a first-, second- or third-place winner voluntarily donates their entire prize to an approved charity or the foundation, BFOUNDATION.RW adds an additional 2,000,000 RWF charitable contribution. The donation and added contribution must be documented under the published rules.'],
      ['Does the additional 2,000,000 RWF go to the winner personally?', "No. It is an additional charitable contribution made by BFOUNDATION.RW alongside the winner's donated prize. The destination and use of the funds should be documented and disclosed."],
      ['Can I donate directly through the website?', 'Only if an official donation feature is enabled. Users should rely on donation information published on the official BFOUNDATION.RW platform.'],
    ],
  },
  {
    section: 'Payments & Refunds',
    items: [
      ['Which payment methods can I use?', 'BFOUNDATION.RW is designed to support multiple approved payment methods. Available options will be displayed at checkout.'],
      ['Why use multiple payment methods?', 'The goal is to make voting accessible to supporters using different payment channels and, as the platform expands, different countries.'],
      ['What happens if my payment fails?', 'The platform should show a failed or pending status and provide instructions for trying again or contacting support.'],
      ['Are paid votes refundable?', 'Paid votes are intended to be non-refundable once successfully completed, subject to applicable law, the published rules and payment-provider requirements.'],
      ['What if I was charged but my vote is missing?', 'Check the payment status and contact official BFOUNDATION.RW support with the transaction reference before purchasing the same votes again.'],
    ],
  },
  {
    section: 'Accounts & Privacy',
    items: [
      ['Why must I sign in before voting?', 'Signing in helps record votes against an account, reduce abuse and provide a secure voting history.'],
      ['Can I see my voting history?', "Yes. The planned user portal includes a history of the user's previous voting activity."],
      ['Why is my email collected?', 'Email may be used for account access, voting records, important notifications and, where permitted, marketing communications.'],
      ['Can I unsubscribe from marketing emails?', 'Where marketing messages are sent, users should have an appropriate unsubscribe option.'],
    ],
  },
  {
    section: 'International Expansion',
    items: [
      ['Is BFOUNDATION.RW only for Rwanda?', 'The project is designed to start in Rwanda and can later expand to additional countries using the same platform architecture.'],
      ['Which countries may be added?', 'The planned expansion can include Burundi, Uganda, Kenya and Tanzania, with additional countries possible as the platform grows.'],
      ['Will each country have a separate website?', 'The planned approach is one main platform with country-specific portals or sections. Users can select a country and access its relevant competitions.'],
    ],
  },
  {
    section: 'Rules & Competition Integrity',
    items: [
      ['Can competition rules change?', 'Rules may vary by category and may be updated when necessary. The applicable rules should always be published on the relevant competition page.'],
      ['How is the voting system protected?', 'The platform should use account controls, payment verification, vote validation, monitoring and backend security controls to protect competition integrity.'],
      ['What happens if suspicious voting is detected?', 'BFOUNDATION.RW may review suspicious activity and take action under the published rules, including invalidating votes or restricting accounts where appropriate.'],
      ['Where can I get official support?', 'Use the official Contact or Support channels displayed on BFOUNDATION.RW. Do not send money to unofficial individuals claiming to represent BFOUNDATION.'],
    ],
  },
  {
    section: 'Website Help',
    items: [
      ['Where can I see active competitions?', 'Visit the Awards section to see active and upcoming categories.'],
      ['Where can I see previous winners?', 'Visit the Hall of Fame section.'],
      ['Where can I nominate someone?', 'Use the Nominate section when community nominations are open.'],
      ['Where can I vote?', "Use the official Vote section or the voting button on an active contestant's official page."],
      ['How can I contact BFOUNDATION.RW?', 'Use the official Contact or Support section of the website.'],
    ],
  },
];

export default function FaqPage() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(null); // "section:index"
  const q = query.trim().toLowerCase();

  const sections = FAQ.map((s) => ({
    ...s,
    items: s.items.filter(([question, answer]) => !q || question.toLowerCase().includes(q) || answer.toLowerCase().includes(q)),
  })).filter((s) => s.items.length);

  return (
    <>
      <PageHero
        eyebrow="FAQ"
        title="Frequently asked questions"
        description="Everything about voting, nominations, prizes, payments and how BFOUNDATION.RW works."
      />
      <section className="faq-page section">
        <div className="faq-page__inner">
          <div className="faq-page__search">
            <Search size={16} />
            <input type="text" placeholder="Search the FAQ…" aria-label="Search the FAQ" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>

          {sections.length === 0 && <p className="faq-page__empty">No question matches your search.</p>}

          {sections.map((s) => (
            <div className="faq-page__group" key={s.section}>
              <h2>{s.section}</h2>
              {s.items.map(([question, answer], i) => {
                const id = `${s.section}:${i}`;
                const isOpen = Boolean(q) || open === id;
                return (
                  <div className={`faq-page__item ${isOpen ? 'is-open' : ''}`} key={id}>
                    <button type="button" aria-expanded={isOpen} onClick={() => setOpen(open === id ? null : id)}>
                      <span>{question}</span>
                      <ChevronDown size={18} />
                    </button>
                    {isOpen && <p>{answer}</p>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
