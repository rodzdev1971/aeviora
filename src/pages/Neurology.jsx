import { useState } from "react";
import { ArrowRight, Brain, Search, Sparkles, Pill, Leaf } from "lucide-react";
import { Link } from "react-router-dom";
import Navbar from "../components/navbar";
import Footer from "../components/footer";
import { t } from "../i18n/language.js";
import { useLanguage } from "../i18n/useLanguage.js";

const concepts = [
  { id: "peptides", title: "Peptides", icon: Sparkles, description: "Explore peptide signaling and related areas of neurological research." },
  { id: "supplements", title: "Supplements/Vitamins", icon: Pill, description: "Learn about dietary supplement ingredients and questions to ask before taking them." },
  { id: "nutrition", title: "Nutrition", icon: Leaf, description: "Explore foods and nutrients that are part of a balanced approach to wellness." },
];

const entries = [
  { name: "Carrier and Signaling Peptides", category: "Peptides", description: "Explore peptides studied for their roles in transporting substances or transmitting signals between cells. Their functions and evidence vary by peptide.", tags: "carrier signaling peptide transport communication" },
  { name: "GHK-Cu", category: "Carrier and Signaling Peptides", description: "A copper-bound tripeptide studied for its role in cellular signaling and tissue repair. Laboratory research on the related GHK peptide has explored its interaction with copper and nerve cells; clinical neurological benefits remain uncertain.", source: "https://pubmed.ncbi.nlm.nih.gov/38599632/", tags: "peptides carrier signaling copper GHK Cu" },
  { name: "GH, GRH and Secretagogue", category: "Peptides", description: "Explore growth hormone-releasing hormones and secretagogues, substances that stimulate the release of growth hormone. Effects, risks, and approval status vary by substance.", tags: "peptides GH GRH GHRH growth hormone releasing hormone secretagogue secretagogues" },
  { name: "Sermorelin", category: "GH, GRH and Secretagogue", description: "A synthetic analogue of growth hormone-releasing hormone that stimulates growth hormone release. It has been studied in growth hormone deficiency; research is needed to establish neurological benefits.", source: "https://pubmed.ncbi.nlm.nih.gov/18031173/", tags: "peptides growth hormone GHRH" },
  { name: "Ipamorelin", category: "GH, GRH and Secretagogue", description: "A growth hormone secretagogue studied for its effects on growth hormone release. The FDA has identified safety concerns and limited safety information for certain routes of administration.", source: "https://www.fda.gov/drugs/human-drug-compounding/certain-bulk-drug-substances-use-compounding-may-present-significant-safety-risks", tags: "peptides growth hormone iparmorelin" },
  { name: "Hexarelin", category: "GH, GRH and Secretagogue", description: "A synthetic peptide studied for its ability to stimulate growth hormone release. Further research is needed to understand clinical effects and safety for different uses.", source: "https://pubmed.ncbi.nlm.nih.gov/7957536/", tags: "peptides growth hormone" },
  { name: "Synthetic Peptides", category: "Peptides", description: "Peptides made through chemical synthesis are studied for a variety of uses. Their effects, evidence, and safety depend on the specific peptide and its intended use.", tags: "peptides synthetic synthesized laboratory" },
  { name: "PT-141 (Bremelanotide)", category: "Synthetic Peptides", additionalCategories: ["Neuropeptides"], description: "Bremelanotide is a synthetic peptide that activates melanocortin receptors. The FDA-approved product Vyleesi is indicated for certain premenopausal women with acquired, generalized hypoactive sexual desire disorder. It is contraindicated in people with uncontrolled hypertension or known cardiovascular disease.", source: "https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/210557s005lbl.pdf", tags: "peptides synthetic neuropeptide melanocortin PT141 bremelanotide Vyleesi" },
  { name: "Nootropics", category: "Peptides", description: "A broad term for substances studied or promoted for cognitive effects. Nootropics are not necessarily peptides, and evidence and risks vary by substance.", source: "https://www.nccih.nih.gov/health/tips/things-to-know-about-dietary-supplements-for-cognitive-function-dementia-and-alzheimers-disease", tags: "cognition focus brain" },
  { name: "PE 22-28", category: "Nootropics", description: "An experimental spadin-derived peptide studied for its effects on TREK-1 channels and behavior in mice. Further human research is needed to assess its effects and safety.", source: "https://pubmed.ncbi.nlm.nih.gov/28955242/", tags: "peptides nootropics nootropic research" },
  { name: "Semax", category: "Nootropics", description: "A synthetic peptide derived from an ACTH fragment. Rodent research has explored its effects on serotonin-related signaling; further research is needed to establish its effects and safety in people.", source: "https://pubmed.ncbi.nlm.nih.gov/16362768/", tags: "peptides nootropics nootropic research" },
  { name: "Pinealon (Epithalon)", category: "Nootropics", description: "An experimental tripeptide studied in laboratory research. Clinical benefits and safety for cognitive enhancement are not established; Pinealon is distinct from Epithalon.", source: "https://khavinson.info/assets/files/skan/2016-khavinson_lin_tarn.pdf", tags: "peptides nootropics nootropic research epithalon EDR" },
  { name: "Neuropeptides", category: "Peptides", description: "Small chains of amino acids that act as signaling molecules in the nervous system. Researchers continue to study their roles in neural communication.", source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12178255/", tags: "neuropeptide brain signaling" },
  { name: "Antioxidants", category: "Peptides", description: "A broad group of substances that interact with free radicals. Antioxidants are not necessarily peptides, and research on supplements varies by ingredient.", source: "https://www.nccih.nih.gov/health/antioxidant-supplements-what-you-need-to-know", tags: "antioxidant antixoxidant oxidative" },
  { name: "Glutathione", category: "Antioxidants", description: "A naturally occurring tripeptide involved in protecting cells, including brain cells, from oxidative stress. Researchers are studying its role in the nervous system and the effects of supplementation; clinical benefits depend on the condition and need further study.", source: "https://pubmed.ncbi.nlm.nih.gov/40313177/", tags: "peptides antioxidant antioxidants GSH" },
  { name: "VIP (Vasoactive Intestinal Peptide)", category: "Neuropeptides", description: "A naturally occurring neuropeptide found in the central and peripheral nervous systems. It participates in signaling involved in several body functions, including digestion and immune regulation.", source: "https://pubmed.ncbi.nlm.nih.gov/22139413/", tags: "peptides neuropeptides vasoactive intestinal peptide VIP" },
  { name: "Oxytocin", category: "Neuropeptides", description: "A naturally occurring peptide hormone and signaling molecule studied for its roles in the nervous system.", source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11072502/", tags: "peptides neuropeptide hormone" },
  { name: "Omega-3 fish oil", category: "Supplements/Vitamins", description: "A supplement source of omega-3 fatty acids. More research is needed on the effects of omega-3s on the brain.", source: "https://ods.od.nih.gov/factsheets/Omega3FattyAcids-Consumer/", tags: "dha epa supplement" },
  { name: "Methylcobalamin", category: "Supplements/Vitamins", description: "Methylcobalamin is a naturally occurring, active form of vitamin B12. Cyanocobalamin is a synthetic form that the body converts into active forms of vitamin B12.", source: "https://pubmed.ncbi.nlm.nih.gov/25820384/", additionalSource: "https://ods.od.nih.gov/factsheets/VitaminB12-HealthProfessional/", tags: "methycobalamine methylcobalamine vitamin B12 cyanocobalamin supplements" },
  { name: "Vitamin B12", category: "Supplements/Vitamins", description: "A nutrient needed to keep nerve and blood cells healthy; supplements are one way to obtain it when appropriate.", source: "https://ods.od.nih.gov/factsheets/VitaminB12-Consumer/", tags: "b12 nerve vitamin" },
  { name: "Fish and seafood", category: "Nutrition", description: "Foods that can provide omega-3 fatty acids, including DHA, a component of cells in the brain.", source: "https://ods.od.nih.gov/factsheets/Omega3FattyAcids-Consumer/", tags: "omega-3 dha food" },
  { name: "Fruits and vegetables", category: "Nutrition", description: "Foods that supply a variety of nutrients and can be part of a balanced eating pattern.", source: "https://www.myplate.gov/eat-healthy/what-is-myplate", tags: "food diet antioxidants" },
];

export default function Neurology({ peptidesOnly = false }) {
  useLanguage();
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();
  const topicNames = ["Synthetic Peptides", "GH, GRH and Secretagogue", "Carrier and Signaling Peptides", "Nootropics", "Neuropeptides", "Antioxidants", "Supplements/Vitamins", "Nutrition"];
  const peptidePageOnlyTopics = ["GH, GRH and Secretagogue", "Carrier and Signaling Peptides"];
  const availableTopics = topicNames.filter((name) => peptidesOnly ? !["Supplements/Vitamins", "Nutrition"].includes(name) : !peptidePageOnlyTopics.includes(name));
  const groups = availableTopics.map((name) => {
    const topic = entries.find((item) => item.name === name) || concepts.find((item) => item.title === name);
    const children = entries.filter((item) => item.category === name || item.additionalCategories?.includes(name));
    const matches = (item) => `${item.name || item.title} ${item.category || ""} ${item.description} ${item.tags || ""}`.toLowerCase().includes(normalized);
    const topicMatches = !normalized || matches(topic) || (normalized === "peptides" && topic.category === "Peptides");
    return { name, topic, children: topicMatches ? children : children.filter(matches), topicMatches };
  }).filter((group) => group.topicMatches || group.children.length > 0);
  const resultCount = groups.reduce((count, group) => count + group.children.length + (group.topicMatches ? 1 : 0), 0);
  const searchTopic = (value) => {
    setQuery(value);
    document.getElementById("neurology-search")?.focus();
  };
  return (
    <div className="min-h-screen bg-aeviora-cream">
      <Navbar />
      <main>
        <section className="bg-aeviora-primaryDark px-6 py-16 text-white sm:py-20">
          <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-aeviora-lightGold">{t(peptidesOnly ? "Explore peptides" : "Explore neurological wellness")}</p>
              <h1 className="mt-4 font-display text-4xl leading-tight sm:text-5xl">{t(peptidesOnly ? "Explore the science of peptides" : "Explore the science of neurological wellness")}</h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-gray-200">{t(peptidesOnly ? "Discover educational information about peptides and prepare for a conversation with your healthcare professional." : "Discover educational information about peptides, supplements, and nutrition, and prepare for a conversation with your healthcare professional.")}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/register" className="inline-flex items-center justify-center gap-2 bg-aeviora-gold px-5 py-3 text-sm font-semibold text-aeviora-black transition hover:bg-aeviora-lightGold">{t("Sign up for free")}<ArrowRight aria-hidden="true" size={17} /></Link>
                <a href="#explore" className="inline-flex items-center justify-center border border-white/50 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10">{t("Explore the topics")}</a>
              </div>
            </div>
            <div className="flex min-h-64 items-center justify-center border border-white/20 bg-white/5 p-8 sm:min-h-80" role="img" aria-label={peptidesOnly ? "Illustration representing peptides" : "Illustration of a brain"}>
              <div className="flex h-56 w-56 items-center justify-center rounded-full border border-aeviora-gold/50 bg-aeviora-gold/10 sm:h-72 sm:w-72">{peptidesOnly ? <Sparkles aria-hidden="true" strokeWidth={0.8} className="h-40 w-40 text-aeviora-lightGold sm:h-52 sm:w-52" /> : <Brain aria-hidden="true" strokeWidth={0.8} className="h-40 w-40 text-aeviora-lightGold sm:h-52 sm:w-52" />}</div>
            </div>
          </div>
        </section>
        <section id="explore" className="scroll-mt-28 bg-white px-6 py-14" aria-labelledby="explore-heading">
          <div className="mx-auto max-w-7xl">
            <p className="text-xs font-semibold uppercase text-aeviora-gold">{t("Educational overview")}</p>
            <h2 id="explore-heading" className="mt-2 font-display text-3xl text-aeviora-charcoal">{t(peptidesOnly ? "Explore peptide topics" : "Explore neurological wellness topics")}</h2>
            <p className="mt-4 max-w-3xl text-base leading-7 text-aeviora-slate">{t("Browse concepts and examples to learn more. Inclusion is educational and does not confirm that a product or service is available or appropriate for you.")}</p>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {concepts.filter((item) => !peptidesOnly || item.id === "peptides").map(({ id, title, icon: Icon, description }) => <article key={id} className="neurology-card border border-aeviora-border bg-aeviora-ivory p-6">
                <Icon aria-hidden="true" className="text-aeviora-primary" size={26} />
                <h3 className="mt-4 font-display text-xl text-aeviora-charcoal">{t(title)}</h3>
                <p className="mt-3 text-sm leading-6 text-aeviora-slate">{t(description)}</p>
                {id === "peptides" ? <nav aria-label={t("Peptide related topics")} className="mt-5 border-t border-aeviora-border pt-4"><p className="text-xs font-semibold uppercase text-aeviora-slate">{t("Related topics")}</p><div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">{["Nootropics", "Neuropeptides", "Antioxidants", "Carrier and Signaling Peptides", "GH, GRH and Secretagogue", "Synthetic Peptides"].filter((name) => availableTopics.includes(name)).map((name) => <button type="button" key={name} onClick={() => searchTopic(name)} className="text-left text-sm font-semibold text-aeviora-primary underline underline-offset-4">{t(name)}</button>)}</div></nav> : <button type="button" onClick={() => searchTopic(title)} className="mt-5 text-sm font-semibold text-aeviora-primary underline underline-offset-4">{t("Explore examples")}</button>}
              </article>)}
            </div>
            <div className="mt-12 border-t border-aeviora-border pt-8">
              <h2 className="font-display text-3xl text-aeviora-charcoal">{t("Search topics and examples")}</h2>
              <div role="search" className="mt-5 max-w-2xl">
                <label htmlFor="neurology-search" className="block text-sm font-semibold text-aeviora-charcoal">{t("Search concepts and ingredients")}</label>
                <div className="mt-2 flex items-center gap-3 border border-aeviora-border bg-white px-4 focus-within:border-aeviora-primary focus-within:ring-2 focus-within:ring-aeviora-softSage"><Search size={19} aria-hidden="true" className="shrink-0 text-aeviora-slate" /><input id="neurology-search" type="search" maxLength={100} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t(peptidesOnly ? "Try neuropeptides or GHK-Cu" : "Try neuropeptides, omega-3, or nutrition")} className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none" aria-describedby="neurology-search-help" /></div>
                <p id="neurology-search-help" className="mt-2 text-xs leading-5 text-aeviora-slate">{t("Search this educational collection by topic, ingredient, or example. Results update as you type.")}</p>
              </div>
              <p role="status" className="mt-6 text-sm text-aeviora-slate">{resultCount} {t("results")}</p>
              {groups.length ? <div className="mt-4 grid items-start gap-4 md:grid-cols-2">{groups.map(({ name, topic, children }) => <article key={name} className="neurology-card border border-aeviora-border bg-aeviora-ivory p-5">
                <p className="text-xs font-semibold uppercase text-aeviora-gold">{t(topic.category || "Concept")}</p>
                <h3 className="mt-2 font-display text-xl text-aeviora-charcoal">{t(name)}</h3>
                <p className="mt-2 text-sm leading-6 text-aeviora-slate">{t(topic.description)}</p>
                {topic.source && <a href={topic.source} className="mt-3 inline-block text-sm font-semibold text-aeviora-primary underline underline-offset-4">{t("Read the source")}</a>}
                {children.length > 0 && <div className="mt-5 space-y-4 border-t border-aeviora-border pt-4">{children.map((item) => <section key={item.name} className="bg-white p-4"><h4 className="font-display text-lg text-aeviora-charcoal">{t(item.name)}</h4><p className="mt-2 text-sm leading-6 text-aeviora-slate">{t(item.description)}</p><a href={item.source} className="mt-3 inline-block text-sm font-semibold text-aeviora-primary underline underline-offset-4">{t("Read the source")}</a>{item.additionalSource && <a href={item.additionalSource} className="ml-4 mt-3 inline-block text-sm font-semibold text-aeviora-primary underline underline-offset-4">{t(item.additionalSourceLabel || "NIH vitamin B12 information")}</a>}</section>)}</div>}
              </article>)}</div> : <p className="mt-4 text-sm text-aeviora-slate">{t("No matches found. Try another term or clear your search.")}</p>}
            </div>
            <p className="mt-8 border-l-2 border-aeviora-gold pl-4 text-sm leading-6 text-aeviora-slate">{t("This page is educational, not medical advice. Evidence and risks vary by product. Discuss supplements and treatments with a licensed healthcare professional, including possible interactions. Compounded drugs are not FDA-approved.")} <a className="underline underline-offset-4" href="https://www.fda.gov/drugs/human-drug-compounding/compounding-and-fda-questions-and-answers">{t("FDA information on compounding")}</a></p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}















