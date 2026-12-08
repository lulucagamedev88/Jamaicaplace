# JAMAIKAPLACE — Guia Prático do Gestor da Plataforma

Este guia foi pensado para quem vai gerir o dia a dia do **Jamaicaplace** sem precisar de conhecimentos de programação.

> **Importante — Estado Atual (DEMO MODE) vs. Produção Futura:**
> - **Já funciona hoje no protótipo (DEMO MODE):** navegação pelas 3 portas, gestão de Places, publicação/edição/remoção de produtos, licitações *Quem Dá Mais?*, carrinho multi-vendedor, alteração de estado de encomendas e troca de perfil (`Cliente`, `Vendedor`, `Admin`). Os dados ficam guardados localmente no navegador ou telemóvel e os pagamentos funcionam em modo de simulação (*Sandbox*).
> - **Funcionalidades futuras (após publicação em nuvem):** moderação centralizada entre vários utilizadores reais em tempo real, aprovação KYC de documentos fiscais, denúncias automáticas de anúncios, notificações push, envio de emails e validação automática de pagamentos reais (MULTICAIXA / UNITEL Money).

---

## 1. Como Aceder ao Painel de Gestão (Admin) no Protótipo Atual
1. Clique no ícone da **Conta** (canto superior direito).
2. Em **Modo de Acesso (Demonstração)**, selecione **Admin**.
3. Clique em **Abrir Painel Administrativo** (ou no separador **Admin** no menu superior).

---

## 2. Como Criar e Gerir Conteúdos e Produtos
- **Publicar um produto novo (já implementado)**:
  1. Entre na porta **Vender** no ecrã inicial.
  2. Escolha o Place adequado (ex.: *Tech Place* para eletrónica, *Fashion Place* para moda).
  3. Preencha título, descrição clara, preço em Kwanzas (Kz), quantidade em stock, estado do artigo e carregue uma fotografia nítida.
  4. Clique em **Publicar Produto no Marketplace**.
- **Editar ou corrigir preços/stock (já implementado)**:
  1. Em **Vender**, abra o separador **Meus Produtos**.
  2. Clique em **Editar** para ajustar título, preço ou stock disponível, ou **Remover** se o artigo já não estiver disponível.
- **Campanhas promocionais**:
  - **Hoje**: utilize o campo **Preço Anterior (Opcional)** ao publicar o artigo para que a plataforma calcule e exiba automaticamente a percentagem de desconto no cartão do produto.
  - **Futuro**: secções dedicadas de campanhas sazonais (ex.: Black Friday, Natal) e cupões de desconto geridos centralmente pelo backend.

---

## 3. Como Gerir Places of Market, Capas e Destaques
- **Criar ou ativar/desativar um Place (já implementado)**:
  1. Aceda ao **Painel Administrativo** (`Admin`) -> separador **Places**.
  2. Preencha o nome do novo Place (ex.: *Gaming Place*), descrição curta para compradores e chamada para vendedores.
  3. Use o botão **Ativar / Desativar** para controlar se o Place aparece ao público.
- **Capas/Banners e Destaques**:
  - **Hoje**: as imagens de capa estão definidas por Place na configuração da aplicação e os produtos mais recentes aparecem no topo da listagem.
  - **Futuro**: carregamento direto de novos banners e seleção manual de "Produtos em Destaque" no painel administrativo ligado à nuvem.

---

## 4. Como Gerir Vendedores e Rever Conteúdos Denunciados
- **Ativação de vendedor (já implementado no fluxo demo)**: novos vendedores preenchem o nome da loja e cidade antes de publicar pela primeira vez.
- **Moderação de produtos publicados (já implementado)**: no separador **Produtos** do Painel Administrativo pode rever todos os anúncios e **Remover** artigos impróprios, repetidos ou com informações incorretas.
- **Aprovação documental (KYC) e fila de denúncias (futuro)**: após a ligação à nuvem, o gestor aprovará os documentos privados dos vendedores e analisará denúncias enviadas pelos clientes antes de suspender contas infratoras.

---

## 5. Como Gerir Licitações em "Quem Dá Mais?"
- **Criar uma nova licitação (já implementado para Admin)**:
  1. Entre em **Quem Dá Mais?** (com perfil `Admin` ativo).
  2. Clique em **Nova Licitação**.
  3. Pode associar um produto já existente no catálogo ou criar um lote exclusivo.
  4. Defina preço base (Kz), incremento mínimo entre ofertas, duração em horas e prazo limite de pagamento.
- **Controlar licitações a decorrer (já implementado)**:
  - No detalhe da licitação ou no Painel Admin -> separador **Quem Dá Mais?**, pode **Ativar**, **Suspender** (em caso de dúvida ou erro) ou **Cancelar**.
- **Pós-encerramento (já implementado + futuro)**:
  - O sistema encerra automaticamente quando o tempo termina, identifica a maior oferta e abre o botão de pagamento para o vencedor. Caso o prazo expire sem pagamento, o administrador decide entre reabrir a licitação ou atribuir ao segundo licitante.

---

## 6. Como Interagir com Clientes e Vendedores
- **Nos produtos (já implementado na interface)**: os compradores têm o botão **Contactar Vendedor** na página de detalhes do produto para enviar dúvidas sobre o artigo.
- **Boas práticas de atendimento**:
  - Responder com cordialidade, confirmar disponibilidade real em stock e combinar claramente o local/prazo de entrega.
  - **Futuro**: caixa de mensagens centralizada entre comprador, vendedor e suporte com histórico guardado na nuvem.

---

## 7. Como Monitorizar Encomendas, Entregas e Reclamações
- **Acompanhamento por loja (já implementado)**:
  1. No Painel **Admin** -> separador **Pedidos** (ou no separador **Vendas** da área **Vender**), veja todas as encomendas divididas por loja.
  2. Atualize o estado logístico à medida que o pedido avança: `Aguardando Pagamento` -> `Pago` -> `Em Preparação` -> `Enviado` -> `Entregue` (ou `Cancelado`).
- **Reclamações e reembolsos (processo operacional + futuro)**:
  - Registar número da encomenda, loja envolvida e contacto do cliente; suspender temporariamente pagamentos ou anúncios em litígio até resolução.

---

## 8. Como Manter a Apresentação e Qualidade da Plataforma
- Verificar que todos os produtos têm **títulos claros** (sem excesso de maiúsculas ou texto confuso), **preços realistas em Kwanzas** e **fotografias nítidas**.
- Garantir que os artigos estão colocados no **Place correto** (ex.: telemóveis no *Tech Place*, roupa no *Fashion Place*).
- Confirmar que artigos sem stock aparecem corretamente marcados como **Esgotado** e não com preços fictícios.

---

## 9. Tarefas que Exigem Administrador Técnico ou Desenvolvedor
O gestor do dia a dia **não precisa nem deve** mexer nestas áreas, que pertencem ao administrador técnico/desenvolvedor:
- Alterar código-fonte, cores globais da marca ou publicar novas versões na loja Android (Play Store).
- Configurar o projeto Firebase, chaves de API, regras de segurança (`firestore.rules` / `storage.rules`) e App Check.
- Integrar credenciais bancárias/pagamentos reais (MULTICAIXA / UNITEL Money).
- Gerir backups automáticos, restauração de bases de dados e atribuição de contas de Superadministrador.

---

## 10. Rotina Sugerida de Gestão

### Rotina Diária
1. Rever novos produtos publicados e remover anúncios fora de padrão ou no Place errado.
2. Verificar licitações em **Quem Dá Mais?** prestes a terminar ou com pagamento pendente.
3. Conferir pedidos em `Aguardando Pagamento` e `Em Preparação`, cobrando atualização de envio aos vendedores.
4. Responder a dúvidas de clientes e vendedores sobre entregas ou artigos.

### Rotina Semanal
1. Avaliar o catálogo de cada **Place of Market** para identificar categorias vazias que precisem de novos produtos ou vendedores.
2. Planear 2 a 4 destaques ou lotes especiais para publicar no **Quem Dá Mais?** durante o fim de semana.
3. Rever avaliações de clientes nos produtos e sinalizar vendedores com atrasos recorrentes.
4. Alinhar com o responsável técnico eventuais melhorias visuais ou campanhas para a semana seguinte.
