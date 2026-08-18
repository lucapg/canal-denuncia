# Programa Fundador — os primeiros clientes reais

> Decidido em 04/08/2026. Substitui a ideia inicial de "1 ano grátis para
> algumas empresas da cidade". O documento de entrega ao cliente é o PDF gerado
> por `scripts/programa-fundador.py`; este arquivo é a fonte da verdade e o
> raciocínio por trás dele.

---

## Por que não foi "um ano grátis"

A direção estava certa — a ausência de clientes reais é o maior buraco da
oferta, e nenhuma verba de mídia o tapa. Três motivos mudaram a estrutura:

1. **Cliente grátis não se comporta como cliente.** Quem não paga não faz
   onboarding, não reclama e não cancela: apenas não usa, em silêncio. E o
   feedback que mais precisamos — *isso vale R$ 299 por mês?* — não pode vir de
   quem nunca enfrentou essa pergunta.
2. **A janela útil de aprendizado é de 60 a 90 dias.** Depois disso o piloto
   deixa de ser piloto e vira usuário gratuito. Um ano só adia a conversa de
   valor para quando já não há acesso nem atenção.
3. **O zero vira preço de referência na praça.** Publicar preço na home é o
   nosso diferencial mais defensável. Se as empresas que receberem de graça são
   as mesmas que vão comentar de nós na mesma cidade, o que se espalha é "eles
   conseguiram de graça" — e a renovação deixa de ser venda e vira aumento a
   partir do zero, a conversa mais difícil que existe.

Um quarto ponto, menor: "depois eles ajudam a divulgar" não tem prazo nem
forma, e depende de boa vontade daqui a doze meses. A contrapartida tem que ser
combinada enquanto a gratidão está fresca.

---

## O desenho

| Item | Definição |
|---|---|
| Quantas empresas | 5 a 8. Não mais — cada uma exige atenção real do fundador. |
| Perfil | 20 a 100 colaboradores (onde o preço faz mais sentido). |
| Vaga prioritária | **Um** escritório de contabilidade ou consultoria de SST. Vale mais que os outros cinco juntos: é a porta do canal de parceiros previsto na Fase 3 da `estrategia-aquisicao.md`. |
| Período grátis | 90 dias (o trial padrão é de 30 — ver `TRIAL_DIAS_TOTAIS`). |
| Preço depois | R$ 49/mês, **qualquer faixa**, **irreajustável por 24 meses**. Do 25º mês em diante, o próprio R$ 49 é corrigido uma vez por ano pelo IPCA (cláusula 6.1 do Termo). O não reenquadramento por porte se mantém **enquanto a assinatura ficar ininterrupta e adimplente**; cancelamento voluntário ou inadimplência acima de 30 dias extingue o benefício, e a recontratação segue a tabela pública. Redação do parecer de 18/08 (`docs/revisao-juridica/parecer-3-2026-08-18.md`). |
| Contrapartida | Escrita e assinada na adesão, não implícita. |

**Por que 24 meses e não "para sempre".** A versão anterior prometia o preço
travado enquanto a assinatura ficasse ativa. Isso conflitava com a cláusula 6 do
Termo, que prevê reajuste anual pelo IPCA: uma carta-compromisso mais favorável
ao cliente prevalece sobre o contrato de adesão numa disputa, e o resultado
seria R$ 49 perpétuo, sem reajuste. O parecer de 18/08 confirmou o prazo e
acrescentou duas travas que faltavam: a manutenção do não reenquadramento por
porte fica condicionada à **continuidade ininterrupta e à adimplência**, e o
cancelamento ou a inadimplência acima de 30 dias **extingue** o benefício. Sem
elas, o risco descrito pelo advogado é o cliente sair de 10 para 1.500
colaboradores alegando imunidade eterna de reajuste.

O parecer também definiu a natureza do documento: a carta é **aditivo de
condições comerciais específicas**, com prevalência expressa sobre o Termo em
valores, prazos e reajuste — não um documento paralelo.

O R$ 49 é o `STARTING_MONTHLY_PRICE` de `src/lib/billing/plans.ts` — não é um número
novo, é a faixa de entrada aplicada a qualquer porte. Para uma empresa de 100 a
499 colaboradores isso representa R$ 299 → R$ 49, o que é generoso de
propósito: são os primeiros, e o desconto tem que doer um pouco para valer a
contrapartida.

Travado **enquanto a assinatura ficar continuamente ativa** — não "para
sempre" solto. Se cancelarem e voltarem, voltam pelo preço de tabela. Isso é
padrão em oferta de fundador e evita o cancelamento sazonal.

---

## A contrapartida — o que pedimos, por escrito

1. **Uma conversa de 30 minutos por mês, nos três primeiros meses.** É o item
   mais valioso da lista e o único com prazo curto: é dele que sai o que
   corrigir no produto.
2. **Um depoimento escrito aos 60 dias de uso**, com nome, cargo e empresa.
   Sessenta dias porque antes disso não há experiência suficiente para um
   depoimento honesto.
3. **Autorização de uso do logotipo** no site e em materiais comerciais.
4. **Duas apresentações nominais** a outras empresas — nome e contato, não um
   "vou divulgar" genérico.

Cada item pode ser recusado individualmente sem perder o preço. Isso não é
concessão: cliente que se sente preso não indica ninguém, e o programa vale
mais pela indicação do que pelo depoimento.

---

## O que precisa ser dito com honestidade na conversa

- **São os primeiros.** O produto está em produção e funcionando, mas não há
  ainda compromisso formal de nível de serviço. O suporte é direto com o
  fundador — o que é uma vantagem real agora e precisa ser dito como o que é.
- **Vão rodar denúncias de verdade.** Assédio, fraude, casos com pessoas reais
  dentro. Se algo falhar no meio de um caso, é o caso real de uma empresa real.
  Combinar como funciona o suporte antes, não depois.
- **Não prestamos consultoria jurídica** e não conduzimos a apuração. A
  ferramenta recebe, organiza e registra; quem apura e responde é o comitê da
  empresa.
- **O que o produto não cobre:** a capacitação periódica prevista na alínea "c"
  do item 1.4.1.1 da NR-1 continua sendo papel da empresa, e o canal não
  substitui o PGR.

---

## Restrições de copy

O documento de entrega segue `copy-sem-parecer-juridico.md` como todo o resto
do material: nenhum valor de multa, nenhum caso de tribunal, nada de Lei
12.846/2013 fora do contexto de administração pública, e nenhuma conclusão
sobre a situação legal de quem lê. O que o texto afirma é o que o produto faz.

---

## Operacional — o que isso exige do sistema

- Hoje a cobrança já é manual (`checkoutUrl()` devolve `null`), então o
  programa não exige nada de código para começar.
- **Quando o Asaas entrar**, estas contas precisam de um estado próprio: 90
  dias de carência e um preço fora da tabela por faixa. Sem isso, o webhook de
  cobrança vai tratá-las como assinatura comum e cobrar o valor da faixa.
- O acompanhamento (quem entrou, quando vence a carência, quais contrapartidas
  já foram entregues) pode ficar numa planilha até existirem cinco. Não vale
  construir tela para isso.

---

## Por que isso importa para a aquisição

Na equação de valor, o termo mais fraco da nossa oferta é a **probabilidade de
funcionar** — e é o único que copy nenhuma resolve. Logotipo real e depoimento
com nome mudam isso mais do que qualquer reescrita de criativo.

Além disso, cinco clientes reais destravam o que uma conta só de tráfego frio
não sustenta: públicos semelhantes, retargeting com base de conversão real e um
número de clientes que pode ser dito em anúncio sem inventar nada.
