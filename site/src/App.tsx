import { useEffect, useMemo, useState } from "react";
import hospitaisJson from "./data/hospitais.json";
import { HospitalTable } from "./components/HospitalTable";
import { Notas } from "./components/Notas";
import { buildDots } from "./lib/dots";
import { fmt } from "./lib/constants";
import { stats } from "./lib/stats";
import type { Hospital } from "./lib/types";
import { Explorador } from "./views/Explorador";
import { Presentation } from "./presentation/Presentation";

const hosp = hospitaisJson as Hospital[];
type Route = "apresentacao" | "explorar";
const fromHash = (): Route => (location.hash.startsWith("#/explorar") ? "explorar" : "apresentacao");

export default function App() {
  const [route, setRoute] = useState<Route>(fromHash);
  useEffect(() => {
    const on = () => { setRoute(fromHash()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const dots = useMemo(() => buildDots(hosp), []);
  const total = useMemo(() => stats(hosp, () => true).n, []);

  if (route === "apresentacao") return <Presentation hosp={hosp} dots={dots} />;

  return (
    <div className="wrap">
      <header>
        <p className="eyebrow">Campinas · nascidos vivos 2016–2025</p>
        <h1 className="page-title">Explore os dados</h1>
        <p className="lede">
          Em quais hospitais as mães pariram, quem elas são e quanto pré-natal tiveram. Cada ponto representa 100 partos.
        </p>
      </header>
      <p className="sr">
        {fmt(total)} partos nos 10 maiores hospitais de Campinas entre 2016 e 2025, separados por tipo de hospital, cor da mãe e número de consultas de pré-natal.
      </p>
      <nav className="tabs" aria-label="Navegação">
        <a className="tab" href="#/">← Apresentação</a>
        <a className="tab" href="#/explorar" aria-current="page">Explorar os dados</a>
      </nav>
      <Explorador hosp={hosp} dots={dots} />
      <HospitalTable hosp={hosp} />
      <Notas />
    </div>
  );
}
