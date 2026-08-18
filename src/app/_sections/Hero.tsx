import Link from "next/link";
import { TRIAL_DIAS_TOTAIS } from "@/lib/billing/assinatura";
import type { Nr1Status } from "@/lib/nr1";
import { STARTING_MONTHLY_PRICE } from "@/lib/billing/plans";
import { COMECAR, DEMO } from "@/content/landing";

// Hero da landing: bandeira do marco da NR-1, H1 outcome-first, os dois CTAs,
// a etiqueta de preço público, os três números-âncora e a ficha de caso
// ilustrativa (decorativa — todo conteúdo essencial está fora dela).
export function Hero({ nr1 }: { nr1: Nr1Status }) {
  return (
    <header className="lp-hero">
      <div className="lp-hero-inner">
        <div className="lp-hero-grid">
          <div>
            <span className="lp-legal-flag">
              <span className="pulse" aria-hidden="true" />
              {nr1.inForce ? (
                <>
                  <strong>{nr1.lead}</strong> desde {nr1.dateLabel}
                </>
              ) : (
                <>
                  <strong>{nr1.lead}</strong> para a fiscalização da NR-1
                </>
              )}
            </span>

            {/* H1 outcome-first (padrão da Frase 7 de
                copy-sem-parecer-juridico.md): descreve o registro que o
                sistema produz, sem afirmar efeito jurídico. "Perguntarem"
                sem sujeito — auditor, juiz, cliente grande — quem lê
                preenche. Atributos de produto descem para o lede. */}
            <h1>
              Se um dia perguntarem o que a sua empresa fez com aquela denúncia,{" "}
              <span className="hl">a resposta vai estar registrada</span>.
            </h1>
            <p className="lp-lede">
              Canal de denúncias com anonimato verificável, protocolo em cada
              relato e trilha de auditoria de quem fez o quê, e quando. Preço
              público, no ar em minutos, 30 dias grátis para testar.
            </p>

            <div className="lp-hero-cta">
              <Link className="btn btn-beacon" href={COMECAR}>
                Começar grátis
              </Link>
              <Link className="btn btn-secondary" href={DEMO}>
                Ver demonstração interativa
              </Link>
            </div>
            {/* Etiqueta de preço — o diferencial mais defensável (nenhum
                concorrente publica preço). Valor vem SEMPRE de plans.ts
                (STARTING_MONTHLY_PRICE); âncora informativa para #precos,
                não um terceiro CTA. */}
            <a className="lp-price-tag" href="#precos">
              <span className="lp-price-tag-value">
                <small>a partir de</small>
                <strong>
                  R$ {STARTING_MONTHLY_PRICE}
                  <span className="per">/mês</span>
                </strong>
              </span>
              <span className="lp-price-tag-note">
                Preço público, sem reunião comercial
                <span className="sr-only"> — ver tabela de preços</span>
                <span className="go" aria-hidden="true">
                  →
                </span>
              </span>
            </a>

            <p className="lp-hero-testlink">
              Quer entender se isso se aplica à sua empresa?{" "}
              <Link href="/diagnostico">
                Faça o diagnóstico informativo de 1 minuto →
              </Link>
            </p>

            {/* Três números-âncora substituindo os bullets de frase — número
                ancora, frase se esquece. "30" vem de TRIAL_DIAS_TOTAIS
                (src/lib/billing.ts), fonte única do prazo de trial. */}
            <ul className="lp-stats">
              <li>
                <span className="lp-stats-value">0</span>
                <span className="lp-stats-label">
                  metadados de identificação
                </span>
              </li>
              <li>
                <span className="lp-stats-value">2 min</span>
                <span className="lp-stats-label">do relato ao protocolo</span>
              </li>
              <li>
                <span className="lp-stats-value">{TRIAL_DIAS_TOTAIS} dias</span>
                {/* Sem "sem cartão": num rótulo curto, a frase é ambígua e
                    pode ser lida como "o pagamento é por cartão" — e a maior
                    parte das empresas paga por boleto ou faturamento com NF.
                    O benefício de não pedir cartão para testar continua dito
                    por extenso na FAQ e no CTA final, onde há espaço para a
                    nuance. */}
                <span className="lp-stats-label">grátis para testar</span>
              </li>
            </ul>
          </div>

          {/* Ficha de caso ilustrativa — a janela do painel sob o facho.
              Decorativa: todo o conteúdo essencial está fora dela.
              Formatos reais: protocolo XXXX-XXXX-XXXX (src/lib/protocol.ts,
              alfabeto sem 0/O/1/I), senha-frase de 3 palavras + 2 dígitos,
              status/categoria do enum real (src/lib/constants.ts). */}
          <aside className="lp-hero-mock" aria-hidden="true">
            <div className="case-mock">
              <div className="case-mock-chrome">
                <span className="mock-dot" />
                <span className="mock-dot" />
                <span className="mock-dot" />
                <span className="case-mock-secure">
                  <svg
                    viewBox="0 0 12 14"
                    width="10"
                    height="12"
                    fill="currentColor"
                  >
                    <path d="M6 0a3.5 3.5 0 0 0-3.5 3.5V5H2a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-.5V3.5A3.5 3.5 0 0 0 6 0Zm2 5H4V3.5a2 2 0 1 1 4 0V5Z" />
                  </svg>
                  Conexão segura
                </span>
              </div>
              <div className="case-mock-body">
                <div className="case-mock-head">
                  <div>
                    <span className="case-mock-cat">Assédio moral</span>
                    <p className="case-mock-proto">
                      <code>KM3N-7WQ4-P2XD</code>
                    </p>
                  </div>
                  <span className="badge badge-recebida">Recebida</span>
                </div>
                <ul className="case-mock-meta">
                  <li>
                    Denunciante: <strong>Anônimo</strong>
                  </li>
                  <li>Enviada há 14 min</li>
                  <li>Triagem de conflito concluída</li>
                </ul>
                <p className="case-mock-excerpt">
                  “Nas reuniões de resultado, quem não bate a meta vem sendo
                  exposto e humilhado na frente de toda a equipe…”
                  <span className="case-mock-caret" />
                </p>
                {/* Este cartão é a visão da EMPRESA. A senha de
                    acompanhamento NUNCA aparece aqui: ela é guardada com
                    Argon2 (src/lib/hash.ts) e nem o FarolSeguro consegue
                    lê-la. Mostrar a senha neste mockup dava a entender que a
                    empresa a vê — o oposto do que o produto faz, e um tiro no
                    próprio argumento de anonimato. Agora o bloco afirma a
                    ausência, que é o diferencial. */}
                <div className="case-mock-access">
                  <span className="case-mock-access-label">
                    Acompanhamento do caso
                  </span>
                  <span>
                    pelo protocolo acima + uma senha que{" "}
                    <strong>só quem relatou tem</strong>
                  </span>
                </div>
                <p className="case-mock-note">
                  Prévia ilustrativa — relatos reais são criptografados.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </header>
  );
}
