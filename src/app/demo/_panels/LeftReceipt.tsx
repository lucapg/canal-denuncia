import { PROTOCOL, SENHA } from "../_roteiro";

// Passo 2, lado de quem denuncia: o recibo com protocolo e senha — as únicas
// credenciais do caso, exibidas uma vez só.
export function LeftReceipt() {
  return (
    <div className="card demo-card">
      <h3 className="demo-card-title">Denúncia enviada</h3>
      <p className="muted demo-hint">
        Guarde estes dados: são a única forma de acompanhar e conversar sobre o
        caso — sem se identificar.
      </p>

      <p className="cred-label">Protocolo</p>
      <div className="cred-block">
        <span className="cred-value">{PROTOCOL}</span>
      </div>

      <p className="cred-label">Senha de acompanhamento</p>
      <div className="cred-block">
        <span className="cred-value">{SENHA}</span>
      </div>

      <div className="notice notice-warn demo-keep">
        Exibidos uma única vez. Sem eles, ninguém — nem a empresa — consegue
        vincular o caso a você.
      </div>
    </div>
  );
}
