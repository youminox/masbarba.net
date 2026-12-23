import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Breadcrumbs from "@/components/Breadcrumbs";
import { SITE_NAME, SITE_URL } from "@/lib/data";

const PAGE_URL = `${SITE_URL}/carlos-eden-lingan-borja/`;

export const metadata: Metadata = {
  title: "Carlos Eden Lingan Borja (Charlie Lingan) — Titular de masbarba.net",
  description:
    "Página oficial de titularidad y transparencia editorial de masbarba.net, proyecto de guías prácticas de crecimiento de barba, recortadoras y barbería masculina dirigido por CARLOS EDEN LINGAN BORJA (Charlie Lingan).",
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: "Carlos Eden Lingan Borja (Charlie Lingan) — Propietario de masbarba.net",
    description:
      "Información legal, editorial y contacto directo con CARLOS EDEN LINGAN BORJA, fundador y director editorial de masbarba.net.",
    url: PAGE_URL,
    siteName: SITE_NAME,
    locale: "es_PE",
    type: "profile",
  },
};

export default function CarlosEdenLinganBorjaPage() {
  const profileSchema = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: PAGE_URL,
    name: "Carlos Eden Lingan Borja — Titular de masbarba.net",
    inLanguage: "es",
    mainEntity: {
      "@type": "Person",
      name: "Carlos Eden Lingan Borja",
      alternateName: "Charlie Lingan",
      email: "info@charlielingan.com",
      url: "https://charlielingan.com",
      sameAs: ["https://charlielingan.com"],
      jobTitle: "Fundador y Director Editorial de masbarba.net",
      image: `${SITE_URL}/images/brand/charlie-lingan.webp`,
    },
  };

  return (
    <>
      <Header />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profileSchema) }}
      />

      <main className="min-h-screen bg-[#f4fbf8]/50 pb-20 pt-8 sm:pt-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: "Inicio", href: "/" },
              { label: "Carlos Eden Lingan Borja" },
            ]}
          />

          {/* Hero Editorial Banner */}
          <section className="mt-6 overflow-hidden rounded-3xl border border-emerald-900/20 bg-gradient-to-br from-[#021a19] via-[#042f2e] to-slate-900 p-7 text-white shadow-xl sm:p-10">
            <div className="flex flex-col items-start gap-7 md:flex-row md:items-center">
              <img
                src="/images/brand/charlie-lingan.webp"
                alt="Carlos Eden Lingan Borja (Charlie Lingan), propietario de masbarba.net"
                className="h-28 w-28 shrink-0 rounded-2xl border-2 border-emerald-400/80 object-cover shadow-lg sm:h-36 sm:w-36"
              />
              <div className="space-y-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                  Titularidad Oficial · Transparencia E-E-A-T
                </span>
                <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[2.65rem]">
                  CARLOS EDEN LINGAN BORJA{" "}
                  <span className="text-emerald-300">(Charlie Lingan)</span>
                </h1>
                <p className="max-w-3xl text-sm leading-relaxed text-slate-200 sm:text-base">
                  Fundador, titular legal y director editorial responsable de{" "}
                  <strong className="text-white">masbarba.net</strong>, publicación
                  especializada en guías prácticas de cuidado facial, crecimiento de
                  barba, selección de recortadoras y cultura de barbería masculina.
                </p>
              </div>
            </div>
          </section>

          {/* Layout Variant 2: Asymmetric Editorial Main + Sticky Credential Sidebar */}
          <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-start">
            {/* Main Editorial Column */}
            <div className="space-y-8 lg:col-span-8">
              {/* Block 1: Ownership & Compliance */}
              <section className="rounded-3xl border border-[#dbe7e2] bg-white p-6 shadow-xs sm:p-8">
                <span className="eyebrow">Responsabilidad Editorial</span>
                <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-[1.75rem]">
                  Titularidad legal y dirección editorial de masbarba.net
                </h2>
                <div className="mt-4 space-y-4 text-[15.5px] leading-relaxed text-slate-600">
                  <p>
                    Este sitio web, <strong className="text-slate-900">masbarba.net</strong>,
                    es propiedad exclusiva de{" "}
                    <strong className="text-slate-900">
                      CARLOS EDEN LINGAN BORJA, más conocido como Charlie Lingan
                    </strong>
                    , quien asume la titularidad legal, la dirección editorial y la
                    supervisión de los estándares de publicación de cada artículo,
                    comparativa y ficha práctica alojada en el dominio.
                  </p>
                  <p>
                    La publicación de esta página de autoría y propiedad responde a
                    nuestro compromiso de transparencia frente a los lectores, cumpliendo
                    con las políticas de calidad de <strong className="text-slate-900">Google AdSense</strong>,
                    los requisitos de divulgación del{" "}
                    <strong className="text-slate-900">
                      Acuerdo Operativo de Amazon Afiliados
                    </strong>{" "}
                    (Amazon Associates Operating Agreement) y los criterios{" "}
                    <strong className="text-slate-900">E-E-A-T</strong> de Google
                    (Experiencia, Conocimiento, Autoridad y Confianza).
                  </p>
                </div>
              </section>

              {/* Block 2: Specific Niche Purpose */}
              <section className="rounded-3xl border border-[#dbe7e2] bg-white p-6 shadow-xs sm:p-8">
                <span className="eyebrow">Misión del Proyecto</span>
                <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-[1.75rem]">
                  Propósito de masbarba.net: guías de barba, recortadoras y barbería masculina
                </h2>
                <div className="mt-4 space-y-4 text-[15.5px] leading-relaxed text-slate-600">
                  <p>
                    Quien busca poblar huecos en las mejillas, reducir la resequedad
                    al aplicar tratamientos tópicos o elegir una recortadora de precisión
                    suele encontrarse con consejos contradictorios y reseñas superficiales.{" "}
                    <strong className="text-slate-900">masbarba.net</strong> nació para
                    ordenar ese conocimiento en protocolos claros, comparativas honestas
                    de ingredientes y herramientas, y rutinas realistas adaptadas a cada
                    etapa del crecimiento del vello facial.
                  </p>
                  <p>
                    Nuestro objetivo es que cada lector ahorre tiempo y dinero tomando
                    decisiones informadas sobre higiene facial, aplicación responsable de
                    fórmulas capilares, mantenimiento en casa y visitas a barberías,
                    respaldando siempre cada guía con criterios verificables y lenguaje
                    directo libre de promesas irreales.
                  </p>
                </div>
              </section>

              {/* Block 3: Business Trajectory Details */}
              <section className="rounded-3xl border border-[#dbe7e2] bg-white p-6 shadow-xs sm:p-8">
                <span className="eyebrow">Experiencia Comprobada</span>
                <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-[1.75rem]">
                  Respaldo empresarial detrás de las guías de cuidado de barba
                </h2>
                <div className="mt-4 space-y-4 text-[15.5px] leading-relaxed text-slate-600">
                  <p>
                    El criterio práctico que define el contenido de masbarba.net proviene
                    de la experiencia directa de Charlie Lingan como emprendedor digital y
                    constructor de marcas consolidadas en comercio electrónico, cuidado
                    personal y operaciones de servicios.
                  </p>
                  <p>
                    Su trayectoria incluye la creación y consolidación de marcas como{" "}
                    <strong className="text-slate-900">You Minox</strong>, referente en
                    cuidado capilar y crecimiento de barba;{" "}
                    <strong className="text-slate-900">Venzzio</strong>, orientada a
                    comercio digital y desarrollo de producto; y{" "}
                    <strong className="text-slate-900">Proflimsa</strong>, firma de
                    servicios empresariales con altos estándares operativos. Esta vivencia
                    real frente a formulaciones, clientes y logística permite evaluar cada
                    herramienta de barbería y rutina capilar desde resultados medibles.
                  </p>
                </div>
              </section>

              {/* Block 4: Founder External Reference (Single Dofollow Link) */}
              <section className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-6 sm:p-8">
                <span className="eyebrow">Referencia Biográfica</span>
                <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-[1.75rem]">
                  Perfil completo del fundador de masbarba.net
                </h2>
                <p className="mt-4 text-[15.5px] leading-relaxed text-slate-700">
                  Si deseas consultar en detalle la biografía profesional, proyectos
                  vigentes, publicaciones y novedades corporativas del titular de este
                  portal de barbería y cuidado facial, puedes visitar la{" "}
                  <a
                    href="https://charlielingan.com"
                    className="font-bold text-emerald-700 underline decoration-emerald-500/60 underline-offset-4 transition hover:text-emerald-900"
                  >
                    web oficial de Charlie Lingan
                  </a>
                  , donde se centraliza su actividad emprendedora y editorial.
                </p>
              </section>

              {/* Block 5: Direct Editorial Contact */}
              <section className="rounded-3xl border border-[#dbe7e2] bg-white p-6 shadow-xs sm:p-8">
                <span className="eyebrow">Atención Directa</span>
                <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-[1.75rem]">
                  Contacto editorial para lectores y consultas de masbarba.net
                </h2>
                <p className="mt-4 text-[15.5px] leading-relaxed text-slate-600">
                  Agradecemos cualquier sugerencia temática sobre rutinas de barba,
                  solicitud de corrección editorial, consulta de derechos de autor o
                  propuesta comercial relacionada con masbarba.net. Puedes escribir
                  directamente al correo oficial del titular:{" "}
                  <a
                    href="mailto:info@charlielingan.com"
                    className="font-bold text-emerald-700 underline underline-offset-4 hover:text-emerald-900"
                  >
                    info@charlielingan.com
                  </a>
                  .
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <a
                    href="mailto:info@charlielingan.com"
                    className="btn btn-buy text-sm"
                  >
                    Escribir a info@charlielingan.com
                  </a>
                  <Link href="/aviso-legal/" className="btn btn-ghost text-sm">
                    Consultar Aviso Legal
                  </Link>
                </div>
              </section>
            </div>

            {/* Sticky Credential Sidebar */}
            <aside className="space-y-6 lg:sticky lg:top-24 lg:col-span-4">
              {/* Verification Card */}
              <div className="rounded-3xl border border-[#dbe7e2] bg-white p-6 shadow-xs">
                <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                  Ficha de Titularidad Verificada
                </p>
                <dl className="mt-4 divide-y divide-slate-100 text-sm">
                  <div className="py-3 first:pt-0">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Propietario Legal
                    </dt>
                    <dd className="mt-1 font-extrabold text-slate-900">
                      CARLOS EDEN LINGAN BORJA
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Nombre Público
                    </dt>
                    <dd className="mt-1 font-bold text-slate-800">
                      Charlie Lingan
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Dominio Editorial
                    </dt>
                    <dd className="mt-1 font-bold text-emerald-700">
                      masbarba.net
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Correo Oficial
                    </dt>
                    <dd className="mt-1">
                      <a
                        href="mailto:info@charlielingan.com"
                        className="font-bold text-emerald-700 hover:underline"
                      >
                        info@charlielingan.com
                      </a>
                    </dd>
                  </div>
                  <div className="py-3 last:pb-0">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Estándares Cumplidos
                    </dt>
                    <dd className="mt-1 text-xs font-medium leading-relaxed text-slate-600">
                      Google E-E-A-T · Google AdSense · Amazon Afiliados
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Business Trajectory Visual Credential Card */}
              <div className="rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-950 to-[#042f2e] p-6 text-white shadow-md">
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Credenciales Empresariales
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Emprendedor digital y constructor de marcas con operación real en
                  productos de cuidado personal y servicios:
                </p>
                <ul className="mt-5 space-y-3">
                  <li className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                    <p className="text-sm font-extrabold text-emerald-300">
                      You Minox
                    </p>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Marca especializada en cuidado capilar y crecimiento de barba.
                    </p>
                  </li>
                  <li className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                    <p className="text-sm font-extrabold text-emerald-300">
                      Venzzio
                    </p>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Iniciativa de comercio electrónico y desarrollo de marcas propias.
                    </p>
                  </li>
                  <li className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                    <p className="text-sm font-extrabold text-emerald-300">
                      Proflimsa
                    </p>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Operación consolidada en servicios corporativos y gestión empresarial.
                    </p>
                  </li>
                </ul>
              </div>

              {/* Internal Legal Navigation */}
              <div className="rounded-3xl border border-[#dbe7e2] bg-white p-6 shadow-xs">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Documentación de masbarba.net
                </p>
                <ul className="mt-3 space-y-2 text-sm font-semibold text-slate-700">
                  <li>
                    <Link
                      href="/aviso-legal/"
                      className="flex items-center justify-between rounded-xl px-3 py-2 transition hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      <span>Aviso Legal</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/politica-de-privacidad/"
                      className="flex items-center justify-between rounded-xl px-3 py-2 transition hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      <span>Política de Privacidad</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/politica-de-cookies/"
                      className="flex items-center justify-between rounded-xl px-3 py-2 transition hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      <span>Política de Cookies</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
