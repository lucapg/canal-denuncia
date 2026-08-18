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

## Pendência técnica conhecida

Não existe mecanismo de desconto ou cupom em `src/lib/billing/`: a assinatura
cobra pela faixa. Enquanto isso não existir, **o R$ 49 é aplicado manualmente**
a cada fundador — pelo painel do Asaas, acompanhando mês a mês. Antes do
terceiro fundador ativo, isso precisa virar campo no banco, ou alguém vai
esquecer e cobrar R$ 299 de quem tem carta assinada.
