# Carta-compromisso do Programa Fundador — modelo

> **Rascunho, não revisado por advogado.** Entra na próxima rodada de revisão
> jurídica (`docs/revisao-juridica/`). Enquanto isso, é o texto que o Lucas
> assina e envia por e-mail junto do link de adesão — nunca uma promessa verbal
> improvisada, que é o que cria obrigação sem registro.

## Por que este documento existe

Os scripts de `abordagem-fundadores.md` dizem "está tudo por escrito no
documento em anexo". Este é o anexo. Ele existe porque **oferta anunciada
vincula o fornecedor**: sem um texto fechado, cada conversa promete uma coisa
diferente e a mais generosa é a que vale numa disputa.

Duas regras ao usar:

1. **Não editar valores nem prazos no meio da conversa.** Se a negociação pedir
   condição diferente, ela vira uma versão nova deste documento, com data — não
   uma frase solta no WhatsApp.
2. **Nada de conclusão jurídica sobre a empresa do cliente**, como em qualquer
   material (`copy-sem-parecer-juridico.md`). Este documento fala de preço e
   contrapartida, não de obrigação legal de quem assina.

## O texto

---

**COMPROMISSO DE CONDIÇÃO DE FUNDADOR — FAROLSEGURO**

Digital LPG (Digital Logic ME, CNPJ [•]), doravante FarolSeguro, registra por
este instrumento a condição comercial oferecida à empresa **[RAZÃO SOCIAL]**,
CNPJ **[•]**, na qualidade de participante do Programa Fundador.

**1. Período sem cobrança.** 90 (noventa) dias contados da ativação da conta,
sem qualquer pagamento e sem exigência de cartão. O trial padrão da plataforma é
de 30 dias; os 90 dias são exclusivos desta condição.

**2. Preço após o período gratuito.** R$ 49,00 (quarenta e nove reais) por mês,
independentemente da faixa de colaboradores em que a empresa se enquadre na
tabela pública. Para referência, a faixa de **[X]** colaboradores é publicada
hoje a R$ **[•]**/mês.

**3. Sem reajuste por 24 meses.** O valor de R$ 49,00 não sofrerá reajuste de
nenhuma natureza durante os 24 (vinte e quatro) meses seguintes ao término do
período gratuito. Do 25º mês em diante aplica-se exclusivamente o reajuste anual
previsto na Cláusula 6.1 do Termo de Adesão — variação positiva acumulada do
IPCA/IBGE, com aviso prévio de 30 dias — **incidente sobre os R$ 49,00**, e não
sobre o preço de tabela da faixa.

**4. A empresa não retorna à tabela por faixa.** Crescer de faixa não altera o
preço aqui registrado. Se o número de colaboradores aumentar, a condição de
fundador permanece.

**5. Contrapartida.** A empresa se compromete a: (a) usar o canal com equipe
real, não apenas em teste; (b) participar de 3 (três) conversas de feedback de
até 30 minutos nos primeiros 90 dias; (c) autorizar, se e quando quiser — nunca
de forma automática —, a menção do seu nome como empresa fundadora. A alínea (c)
é opcional e sua recusa não afeta as demais condições.

**6. Se a empresa cancelar.** O cancelamento é livre a qualquer tempo, sem multa.
Cancelando, a condição de fundador se encerra; uma nova contratação futura segue
a tabela pública vigente.

**7. Relação com o Termo de Adesão.** Em tudo o que não conflitar com este
documento, aplica-se o Termo de Adesão vigente em farolseguro.com.br/termos
(versão [•]), aceito no ato do cadastro. Havendo divergência quanto a preço e
reajuste nos primeiros 24 meses, prevalece o que está escrito aqui.

Curitiba, [DATA].

Lucas P. Guimarães — Digital LPG / FarolSeguro

---

## Antes de enviar, conferir

- [ ] Razão social e CNPJ da empresa corretos.
- [ ] Faixa e preço público da faixa preenchidos com a tabela real
      (`src/lib/billing/plans.ts` é a fonte única: 1–19 = R$ 49; 20–99 = R$ 99;
      100–499 = R$ 299; 500–1999 = R$ 799).
- [ ] Versão do Termo preenchida com a vigente (`CURRENT_TERMS_VERSION`).
- [ ] CNPJ da Digital LPG preenchido.
- [ ] Enviado por e-mail, com o PDF anexo — não colado no corpo de mensagem de
      rede social.

## Como registrar no sistema

Depois da carta assinada, abra `/backoffice/empresas/<id>` e preencha o card
**Condição de fundador**: a mensalidade (R$ 49) e a data de fim da proteção
contra reajuste (24 meses após o término dos 90 dias gratuitos). A partir daí é
esse valor que o checkout cobra, que a empresa vê na página de assinatura e que
entra no MRR — sem ninguém digitar preço no painel do Asaas.

Duas coisas que o sistema **não** faz sozinho, de propósito:

- **Não reajusta.** Passada a data, o backoffice passa a mostrar "reajuste
  liberado desde …" e nada muda no valor. Aplicar o IPCA é ato manual, com
  aviso de 30 dias ao cliente (Cláusula 6.1).
- **Não remove a condição quando a empresa cresce.** É justamente o que a
  cláusula 4 desta carta promete. O botão "Remover condição" existe para o caso
  de a carta ter sido encerrada — não para atualizar faixa.
