import { BRAND } from "@/lib/brand";
import { COMPARATIVO } from "@/content/landing";

// Comparativo honesto — uma linha por critério, com a coluna do FarolSeguro
// destacada (col-us).
export function Comparativo() {
  return (
    <section className="lp-section lp-section-tight">
      <div className="lp-section-head">
        <span className="eyebrow">Comparativo honesto</span>
        <h2>{BRAND.name} x canais tradicionais</h2>
      </div>
      <div className="lp-compare">
        <table>
          <thead>
            <tr>
              <th scope="col"></th>
              <th scope="col" className="col-us">
                {BRAND.name}
              </th>
              <th scope="col">Canais tradicionais</th>
            </tr>
          </thead>
          <tbody>
            {COMPARATIVO.map((linha) => (
              <tr key={linha.criterio}>
                <th scope="row">{linha.criterio}</th>
                <td className="col-us mark-yes">{linha.nosso}</td>
                <td className="mark-no">{linha.tradicional}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
