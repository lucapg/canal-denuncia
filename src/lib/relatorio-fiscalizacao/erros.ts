// Erros tipados do módulo. As superfícies (backoffice, painel, /verificar)
// tratam por `codigo`; `message` já vem em pt-BR e pode ir para a tela.
export type CodigoErroRelatorio =
  | "EMPRESA_NAO_ENCONTRADA"
  | "TERMO_SEM_CLAUSULA_8" // Company.termsVersion anterior a v9 (ou nulo)
  | "PERIODO_INVALIDO" // dia malformado, início > fim ou fim no futuro
  | "DADOS_INVALIDOS" // solicitante/destinatário/tipo vazios ou longos demais
  | "CONTEUDO_NAO_PERMITIDO" // guarda de runtime encontrou string fora do vocabulário
  | "RELATORIO_NAO_ENCONTRADO"
  | "JA_REVOGADO"
  | "MOTIVO_OBRIGATORIO";

export class ErroRelatorio extends Error {
  readonly codigo: CodigoErroRelatorio;
  constructor(codigo: CodigoErroRelatorio, mensagem: string) {
    super(mensagem);
    this.name = "ErroRelatorio";
    this.codigo = codigo;
  }
}

export class ErroConteudoNaoPermitido extends ErroRelatorio {
  readonly caminho: string;
  constructor(caminho: string, motivo: string) {
    super(
      "CONTEUDO_NAO_PERMITIDO",
      `Emissão abortada: conteúdo fora do vocabulário de metadados em "${caminho}" (${motivo}).`,
    );
    this.name = "ErroConteudoNaoPermitido";
    this.caminho = caminho;
  }
}
