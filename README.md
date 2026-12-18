# Tia Cris Transporte Escolar

Site institucional responsivo da **Tia Cris Transporte Escolar**, com embarques na Zona Leste de São Paulo somente para alunos do Colégio da Polícia Militar — Unidade Penha.

## Recursos

- Identidade visual própria com Ducato e iniciais TC
- Informações de experiência, documentação e regiões atendidas
- Consulta automática de CEP pela API pública do ViaCEP
- Comparação do CEP de embarque com a base de cobertura
- Encaminhamento personalizado para o WhatsApp
- Layout responsivo e acessível
- SEO técnico com título e descrição local, canonical, dados estruturados, robots.txt e sitemap.xml
- FAQ com informações de atendimento
- Mensagens de WhatsApp preenchidas com os dados necessários para avaliar a rota
- Publicação automática pelo GitHub Pages

## Contato

**Telefone e WhatsApp:** [11 99359-1031](https://wa.me/5511993591031)  
**Horário de atendimento pelo WhatsApp:** das 9h às 19h  
**Faixa escolar:** Educação Infantil ao Ensino Médio

## Publicação

O workflow `.github/workflows/pages.yml` publica o conteúdo da branch `main` no GitHub Pages após cada atualização.

> Serviço independente, sem vínculo institucional com instituições de ensino, a Polícia Militar, a Guarda Civil Metropolitana ou outros órgãos públicos.


## Atualização de 24/11/2026

- Consulta de CEP na página Transporte 2027, com a mesma base de cobertura da inicial.
- Mensagens de orçamento preservam o contexto 2027/Unidade Penha sem inserir automaticamente CEP ou endereço nos links.
- Tratamento de falhas com tempo limite de 10 segundos por requisição e nova tentativa, sem recarregar a página.
- Eventos personalizados incluem `page_type` e `page_path`; WhatsApp inclui `click_source` e `coverage_status`.
- Metadados do sitemap atualizados; canonical e robots preservados.

### Validação

Execute `node tests/site.test.cjs`. No navegador, selecione a Unidade Penha e confira as três páginas com os exemplos abaixo.

| Entrada | Resultado esperado |
| --- | --- |
| 03514-001 | Região atendida, botão de orçamento |
| 03557-000 | Atendimento sob consulta, botão de disponibilidade |
| 01001-000 | Região não atendida, sem botão de confirmação no resultado |
| 123 | Erro de formato, sem consulta externa |

Os CEPs são exemplos públicos da base para testes, sem associação a um cliente. A disponibilidade final continua dependendo da confirmação da Tia Cris.

### Configuração necessária no GA4

Na propriedade G-RCFSHQJ4Z1, as quatro dimensões de escopo Evento foram verificadas em 14/12/2026:

| Nome sugerido | Parâmetro |
| --- | --- |
| Página do site | page_type |
| Origem do botão WhatsApp | click_source |
| Cobertura do CEP | coverage_status |
| Tipo de erro de CEP | error_type |

`coverage_status`: confirmed = região atendida; possible = sob consulta; denied = fora da área; not_consulted = clique sem resultado de CEP associado. Não representa vaga garantida.

O clique considera a última classificação exibida na mesma página até editar o campo ou consultar novamente. Um clique no WhatsApp não comprova envio de mensagem, orçamento ou contratação. Não cadastrar nomes, telefones ou endereços como dimensões. Os testes automatizados usam uma função gtag simulada, sem envio ao GA4.

### Links identificados para próximas divulgações

Usar somente nos canais externos; não adicionar UTM aos links internos do site.

- WhatsApp: https://tiacristransporteescolar.com.br/matriculas-2027-transporte-escolar-unidade-penha/?utm_source=whatsapp&utm_medium=messaging&utm_campaign=transporte_2027
- Instagram: https://tiacristransporteescolar.com.br/matriculas-2027-transporte-escolar-unidade-penha/?utm_source=instagram&utm_medium=social&utm_campaign=transporte_2027
- Parceiros: https://tiacristransporteescolar.com.br/matriculas-2027-transporte-escolar-unidade-penha/?utm_source=parceiros&utm_medium=referral&utm_campaign=transporte_2027

As campanhas não foram enviadas automaticamente. Para medir contratos, registrar separadamente a origem, se houve orçamento e se houve contratação, usando um controle privado.

## Revisão de 14/12/2026

- GA4 vinculado à propriedade de domínio do Search Console. O evento principal `whatsapp_click` mede a abertura pretendida da conversa.
- `enrollment_click` identifica acessos internos à página de matrículas por `page_type` e `click_source` (hero, banner ou route_card). Não utilizar UTMs internas.
- `error_type` distingue invalid_format em `cep_invalid`, not_found e service_unavailable em `cep_error`. Valores ausentes devem permanecer separados, inclusive antes do cadastro de cada dimensão.
- Título e descrição da página inicial, acesso a Matrículas 2027 e botões de orçamento e CEP revisados. Comparar 15/12/2026 a 11/01/2027 com 16/11 a 13/12/2026 após consolidação. Separar celular, página de entrada, cliques e consultas. Considerar os testes de 03/12 no período de referência.

## Atualização de 18/12/2026

O destino escolar é único. A Tia Cris atua de forma particular e independente, sem vínculo institucional com o colégio. As regiões indicam onde há embarque. A disponibilidade de vaga depende da avaliação da rota.

Na página inicial, na página da rota e na de 2027, os atalhos de orçamento e contato levam à pergunta sobre a unidade. A escolha vale para a página atual. A opção de outra escola exibe o aviso sem encaminhamento. Alterar a resposta limpa o CEP e os links e invalida consultas pendentes. Quem confirma a unidade pode consultar o embarque ou informar o bairro pelo WhatsApp se estiver sem o CEP. A mensagem menciona a unidade e a situação de ingresso. O site não inclui o CEP digitado nem o endereço no link.

### Leitura dos eventos do GA4

| Evento | Quando ocorre |
| --- | --- |
| school_confirmed | Seleção de estudante atual da Unidade Penha |
| school_future | Seleção de ingresso em 2027 na Unidade Penha |
| school_outside | Seleção de outra escola ou unidade |
| cep_result | Classificação de um CEP válido, com coverage_status |
| whatsapp_click | Clique em um link efetivo para o WhatsApp |
| whatsapp_qualified | Mesmo clique após declaração de que a unidade é a atendida |

Não somar os dois eventos de WhatsApp. A qualificação confirma o destino declarado. Para avaliar a cobertura, separar confirmed, possible e not_consulted. A origem click_source agora indica o ponto final de saída (cep_result, cep_fallback ou without_cep). Os atalhos internos deixaram de abrir diretamente o WhatsApp. A distribuição por botão anterior a esta versão não é diretamente comparável. O evento de seleção é contado novamente se o visitante mudar sua escolha. Conferir usuários por evento e acompanhar à parte as conversas, os pedidos de orçamento e as contratações.

Validar com node tests/site.test.cjs. A simulação não envia dados ao Google nem mensagens ao WhatsApp.
