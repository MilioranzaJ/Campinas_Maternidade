import { useEffect, useMemo, useState } from "react";
import hospitaisJson from "./data/hospitais.json";
import { HospitalTable } from "./components/HospitalTable";
import { Notas } from "./components/Notas";
import { buildDots } from "./lib/dots";
import { fmt } from "./lib/constants";
import { stats } from "./lib/stats";
import type { Hospital } from "./lib/types";
import { Explorador } from "./views/Explorador";
import { Passo } from "./views/Passo";

const hosp = hospitaisJson as Hospital[];
type Route = "passo" | "explorar";
const fromHash = (): Route => (location.hash.startsWith("#/explorar") ? "explorar" : "passo");

export default function App() {
  const [route, setRoute] = useState<Route>(fromHash);
  useEffect(() => {
    const on = () => setRoute(fromHash());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const dots = useMemo(() => buildDots(hosp), []);
  const total = useMemo(() => stats(hosp, () => true).n, []);

  return (
    <div className="wrap">
      <header>
        <p className="eyebrow">Campinas · nascidos vivos 2016–2025</p>
        <h1>Onde e como nascem os bebês de Campinas</h1>
        <p className="lede">
          Em quais hospitais as mães pariram, quem elas são e quanto pré-natal tiveram. Cada ponto representa 100 partos.
        </p>
      </header>
      <p className="sr">
        {fmt(total)} partos nos 10 maiores hospitais de Campinas entre 2016 e 2025, separados por tipo de hospital, cor da mãe e número de consultas de pré-natal.
      </p>

      <nav className="tabs" aria-label="Visualizações">
        <a className="tab" href="#/" aria-current={route === "passo" ? "page" : undefined}>Passo a passo</a>
        <a className="tab" href="#/explorar" aria-current={route === "explorar" ? "page" : undefined}>Explorar os dados</a>
      </nav>

      {route === "passo" ? <Passo hosp={hosp} dots={dots} /> : <Explorador hosp={hosp} dots={dots} />}

      <HospitalTable hosp={hosp} />
      <Notas />
    </div>
  );
}
