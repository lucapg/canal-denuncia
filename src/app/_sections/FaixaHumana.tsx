// Faixa humana — credibilidade: gente cuidando de gente.
export function FaixaHumana() {
  return (
    <section className="lp-section">
      <div className="lp-photo-band">
        {/* Foto: Pexels (licença livre para uso comercial, sem atribuição) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="lp-photo"
          src="/img/comite-conversa.jpg"
          alt="Duas profissionais conversando em um escritório"
          width={1200}
          height={800}
          loading="lazy"
        />
        <div>
          <span className="eyebrow">Gente cuidando de gente</span>
          <h2>Por trás do canal, pessoas</h2>
          <p>
            Quem relata é protegido pelo anonimato de ponta a ponta. Quem apura
            — o comitê da sua empresa — recebe cada caso organizado, com
            protocolo, prazo e um chat para responder com respeito.
          </p>
          <p>
            O canal não substitui a escuta: ele garante que nenhum relato se
            perca e que cada resposta fique registrada. É assim que a confiança
            se constrói — dos dois lados.
          </p>
        </div>
      </div>
    </section>
  );
}
