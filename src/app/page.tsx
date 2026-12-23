import { Contact } from "@/components/home/Contact";
import { Experience } from "@/components/home/Experience";
import { Capabilities } from "@/components/v2/Capabilities";
import { IdentityHero } from "@/components/v2/IdentityHero";
import { LabTeaser } from "@/components/v2/LabTeaser";
import { ResumeWork } from "@/components/v2/ResumeWork";
import { WorkSection } from "@/components/v2/WorkSection";
import { getProducts } from "@/content/products";
import { publishedProjects } from "@/content/projects";
import { personJsonLd } from "@/content/structured-data";

/**
 * v2 home — "The Control Room" (handoff/DESIGN.md v2): identity, selected work
 * (the wall, or the zero-product state), categories, résumé-based systems,
 * experience, the Lab and contact. Section numbers follow what is present.
 */
export default function Home() {
  const products = getProducts();
  const resume = publishedProjects();
  const sections = products.length ? ["Categories", "Experience", "Lab", "Contact"] : ["Experience", "Lab", "Contact"];
  const label = (name: string) => `${String(sections.indexOf(name) + 2).padStart(2, "0")} / ${name}`;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd()) }} />
      <IdentityHero products={products} />
      <WorkSection products={products} resume={resume} />
      {products.length ? <Capabilities products={products} label={label("Categories")} /> : null}
      {products.length ? (
        <section id="resume-work" className="section rule-top" aria-labelledby="resume-work-title">
          <div className="container">
            <ResumeWork projects={resume} />
          </div>
        </section>
      ) : null}
      <Experience label={label("Experience")} />
      <LabTeaser label={label("Lab")} />
      <Contact label={label("Contact")} />
    </>
  );
}
