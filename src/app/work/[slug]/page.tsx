import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "@/components/icons";
import { BookingLink } from "@/components/site/BookingLink";
import { socialMetadata } from "@/content/social";
import { VideoPlayer } from "@/components/media/VideoPlayer";
import { ProjectArt } from "@/components/work/ProjectArt";
import { MediaActions } from "@/components/work/MediaActions";
import { Walkthrough } from "@/components/work/Walkthrough";
import { StoryOutcome } from "@/components/work/StoryOutcome";
import { InvoiceDemo } from "@/components/demo/InvoiceDemo";
import { SearchDemo } from "@/components/demo/SearchDemo";
import { InventoryDemo } from "@/components/demo/InventoryDemo";
import { getProject, nextProject, publishedProjects, type Basis } from "@/content/projects";
import { ProductPage } from "@/components/v2/ProductPage";
import { getProduct, getProducts, neighbours } from "@/content/products";
import { toWorkItem } from "@/content/work-items";
import styles from "./page.module.css";

export const dynamicParams = false;

/** Résumé case studies (v1) and approved products (v2) share /work/[slug]. */
export function generateStaticParams() {
  const legacy = publishedProjects().map((p) => p.slug);
  const products = getProducts().map((p) => p.slug);
  const clash = products.find((s) => legacy.includes(s));
  if (clash) throw new Error(`Product slug "${clash}" collides with a résumé case study`);
  return [...legacy, ...products].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (product) {
    const description = [product.purpose, product.role].filter(Boolean).join(" ");
    return {
      title: product.name,
      description,
      alternates: { canonical: `/work/${slug}` },
      ...socialMetadata({ title: product.name, description, path: `/work/${slug}`, article: true }),
    };
  }
  const project = getProject(slug);
  if (!project) return {};
  const description = `${project.problem} ${project.result}`;
  return {
    title: project.title,
    description,
    alternates: { canonical: `/work/${slug}` },
    ...socialMetadata({ title: project.title, description, path: `/work/${slug}`, article: true }),
  };
}

const BASIS_LABEL: Record<Basis, string> = {
  record: "From the record",
  reconstruction: "In the reconstruction",
};

function BasisTag({ basis }: { basis: Basis }) {
  return (
    <span className="basis" data-basis={basis}>
      {BASIS_LABEL[basis]}
    </span>
  );
}

export default async function ProjectPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (product) {
    const n = neighbours(slug);
    return <ProductPage product={product} prev={n?.prev} next={n?.next} />;
  }
  const project = getProject(slug);
  if (!project) notFound();

  // On a case study, "Try demo" points at the demo embedded below (#try).
  const item = { ...toWorkItem(project), demoHref: project.demo ? "#try" : null };
  const next = nextProject(slug);
  const demoLink = project.demo ? "#try" : null;

  return (
    <>
      <article className={styles.page} aria-labelledby="project-title">
        <div className="container">
          <nav aria-label="Breadcrumb" className={styles.crumbs}>
            <ol>
              <li>
                <Link href="/#work">
                  <ArrowLeft size={14} /> Work
                </Link>
              </li>
              <li aria-current="page">{project.shortTitle}</li>
            </ol>
          </nav>

          <header className={styles.header} data-motif={project.motif}>
            <div className={styles.headText}>
              <p className="label">
                {project.index} · {project.employer.name} · {project.employer.period}
              </p>
              <h1 id="project-title" className={styles.title}>
                {project.title}
              </h1>
              <p className={styles.outcomeText}>{project.outcome}</p>
            </div>
            <div className={styles.headOutcome}>
              <StoryOutcome project={project} />
            </div>
          </header>

          <section id="media" className={styles.media} aria-labelledby="media-title">
            <h2 id="media-title" className="visually-hidden">
              Media
            </h2>
            <div className={styles.mediaMain}>
              {item.video ? (
                <VideoPlayer
                  video={item.video}
                  fallbackHref={demoLink}
                  fallbackLabel={project.demo?.label ?? "Try the demo"}
                />
              ) : (
                <ProjectArt project={project} sizes="(min-width: 1024px) 66vw, 100vw" priority />
              )}
            </div>
            <aside className={styles.mediaSide} aria-label="Summary">
              <dl className={styles.facts}>
                <div>
                  <dt className="label">The problem</dt>
                  <dd>{project.problem}</dd>
                </div>
                <div>
                  <dt className="label">My contribution</dt>
                  <dd>{project.contribution}</dd>
                </div>
                <div>
                  <dt className="label">Scoped result</dt>
                  <dd>{project.result}</dd>
                </div>
              </dl>
              <MediaActions item={item} showCaseStudy={false} />
              <BookingLink variant="inline" />
            </aside>
          </section>

          {/* The numbered walkthrough sits directly under its illustration (media above). */}
          {project.walkthrough ? <Walkthrough project={project} showFigure={false} /> : null}

          <div className={styles.body}>
            {project.sections.map((s) => (
              <section key={s.heading} className={styles.section} aria-labelledby={`h-${slugify(s.heading)}`}>
                <div className={styles.sectionHead}>
                  <h2 id={`h-${slugify(s.heading)}`} className={styles.sectionTitle}>
                    {s.heading}
                  </h2>
                  <BasisTag basis={s.basis} />
                </div>
                <div className={styles.sectionBody}>
                  {s.body.map((para) => (
                    <p key={para}>{para}</p>
                  ))}
                </div>
              </section>
            ))}

            <section className={styles.section} aria-labelledby="h-verified">
              <div className={styles.sectionHead}>
                <h2 id="h-verified" className={styles.sectionTitle}>
                  Verified results
                </h2>
                <BasisTag basis="record" />
              </div>
              <div className={styles.sectionBody}>
                <ul className={styles.results}>
                  {project.verifiedResults.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                <p className={styles.note}>
                  Each line is a separate résumé statement for {project.employer.name} ({project.employer.period});
                  figures are not combined or extrapolated.
                </p>
              </div>
            </section>

            <section className={styles.section} aria-labelledby="h-tools">
              <div className={styles.sectionHead}>
                <h2 id="h-tools" className={styles.sectionTitle}>
                  Relevant tools
                </h2>
                <BasisTag basis="record" />
              </div>
              <div className={styles.sectionBody}>
                <ul className={styles.tools}>
                  {project.stack.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            </section>
          </div>


        </div>
      </article>

      {project.demo?.kind === "invoice" ? <InvoiceDemo id="try" label="Try it · Interactive reconstruction" /> : null}
      {project.demo?.kind === "search" ? (
        <div className="container section">
          <SearchDemo id="try" />
        </div>
      ) : null}
      {project.demo?.kind === "inventory" ? (
        <div className="container section">
          <InventoryDemo id="try" />
        </div>
      ) : null}

      <nav className={`container ${styles.end}`} aria-label="Next steps">
        <Link href={`/work/${next.slug}`} className={styles.next}>
          <span className="label">Next project · {next.index}</span>
          <span className={styles.nextTitle}>
            {next.title} <ArrowRight size={22} />
          </span>
        </Link>
        <div className={styles.endBook}>
          <p>Want to talk through a system like this?</p>
          <BookingLink variant="primary" />
        </div>
      </nav>
    </>
  );
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
