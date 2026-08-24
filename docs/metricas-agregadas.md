# Métricas agregadas — números verificáveis para a landing (quando houver base)

> Preparação dos P2 itens 5 e 10 de `concorrencia-aliant-site.md` (§5.1),
> escrita em 23/08/2026. Estado da base na data (produção, só contagens):
> 3 empresas (nenhuma fundadora), 36 relatos — **todos da empresa-demo**.
> Conclusão: **nada é publicável hoje**, e não há nada a "começar a coletar":
> tudo o que as métricas precisam o schema já grava. Este doc fixa as
> definições e as regras para o dia em que o gatilho disparar.

## Por que isso existe

A prova mais forte do concorrente-líder são pesquisas próprias com base
proprietária ("235.677 denúncias de 2024") — gateadas. O nosso contraponto,
quando houver base: poucos números, **abertos, com definição publicada** ao
lado de cada um. Número sem definição é o que criticamos no site deles.

## As métricas (definições exatas)

Todas computáveis só de METADADOS — mesma regra do relatório à fiscalização
(nenhum conteúdo de relato, nenhuma identidade, nunca por empresa):

| Métrica | Definição | Fonte no schema |
|---|---|---|
| Mediana até a 1ª resposta do comitê | mediana de `min(Message.createdAt onde sender="ADMIN") − Report.createdAt`, por relato com ≥ 1 resposta | `Message.sender/createdAt`, `Report.createdAt` |
| % de relatos respondidos em ≤ 7 dias | relatos com 1ª resposta do comitê em até 7 dias corridos ÷ relatos do período | idem |
| % de relatos anônimos | relatos sem identificação voluntária ÷ total | `Report` (campo de identificação opcional) |
| % de casos concluídos | status `CONCLUIDA`/`ARQUIVADA` ÷ relatos com mais de 30 dias | `Report.status`, transições no `AuditLog` |
| Relatos registrados (total) | contagem simples | `Report` |

Nota para o dia da implementação: `AuditLog.detail` tem leitor privilegiado
— o parser de transições é `src/lib/relatorio-fiscalizacao/transicoes.ts`,
único declarado. A métrica de conclusão consome as transições por ele, não
lendo `detail` por conta própria (achado preventivo do check nº 7).

Invariantes de honestidade: janela de tempo explícita ao lado do número;
excluir a empresa-demo e canais em teste; nunca segmentar por categoria em
público enquanto a base for pequena (categoria agregada de base minúscula
vira fofoca setorial); refazer o número a cada publicação, nunca congelar.

## Piso de publicação (proposta — decisão do Lucas)

Publicar somente quando **as duas** condições valerem:
1. **≥ 10 empresas ativas** fora da demo (nenhum número permite inferência
   sobre uma empresa específica);
2. **≥ 100 relatos reais** acumulados.

Antes disso, os únicos números públicos seguem sendo os de PRODUTO, que já
estão no hero e não dependem de volume ("0 metadados de identificação",
"2 min do relato ao protocolo", "30 dias grátis").

## Onde vai aparecer

1. Faixa de 3 números na landing (padrão visual: numeral grande em Besley
   com `tabular-nums`, âmbar; legenda com a definição curta e a janela).
2. Depois, talvez `/numeros`: página com as definições completas — a versão
   aberta do que o concorrente gateia. Só com o piso batido.

## O que NÃO fazer

- Número de cliente individual, mesmo anonimizado ("um cliente do setor X
  recebeu N relatos").
- Comparação nominal com concorrente.
- Projeção ("estimamos que..."): só contagem do que aconteceu.
- Coleta nova no produto para fins de métrica: se uma métrica pedir campo
  novo, ela está errada — a régua é computar do que o tratamento já registra.
