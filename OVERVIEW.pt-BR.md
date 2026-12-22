O Amrita+ é uma visualização de barra lateral em que você cria grupos para seus projetos ou agrupa os workspaces por status ou rótulo. As linhas dos workspaces mostram o status do agente e podem incluir branch, pull request, verificações e serviços.

## Configuração

- Requer Paseo 0.16.0 ou posterior no daemon e no app.
- Depois de instalar, escolha **Amrita+** em **Configurações > Barra lateral**. Escolha ali a barra lateral padrão para voltar.
- Selecione o botão de controles deslizantes no topo da visualização para abrir as **Preferências de exibição**. Lá você muda os campos das linhas, o tamanho do texto, a altura da linha ou o recuo.
- Disponível em inglês, chinês (simplificado), japonês, coreano, espanhol, francês, português (Brasil), russo e árabe.

## Organizar

- **Grupos e subgrupos:** coloque projetos em grupos, com um nível de subgrupos, cada um com uma cor e um ícone ou emoji.
- **Arrastar para organizar:** reordene grupos, subgrupos, projetos e workspaces fixados, ou arraste um projeto para outro grupo. Em telas sensíveis ao toque, mantenha pressionado primeiro.
- **Recolher:** grupos e projetos recolhidos mostram uma contagem, e um ponto de status quando algo precisa de atenção ou está em execução. O botão Recolher tudo no cabeçalho recolhe ou expande todas as seções de uma vez. As seções também podem começar recolhidas.
- **Abrir o primeiro espaço:** opcional. Um clique no nome de um projeto abre o primeiro workspace dele, e a seta recolhe o projeto.
- **Ícones de projeto:** opcional. Os nomes dos projetos mostram o ícone de projeto do Paseo, enviado nas configurações do projeto no Paseo ou encontrado no repositório, no lugar do ícone do Amrita+. Projetos sem ícone mantêm o ícone do Amrita+.
- **Agrupar por:** projeto, status ou rótulo.
- **Ordem:** por nome, última atividade ou data de criação, ou Manual para arrastar os workspaces para uma ordem salva. Em Manual, Espaços novos define onde ficam os que não foram arrastados.
- **Limites:** mostre os poucos workspaces mais recentes por seção de projeto ou rótulo, e oculte os que estão sem uso há um número definido de dias. O restante fica atrás de uma linha Mostrar mais, a contagem do cabeçalho continua sendo a total, o workspace aberto sempre aparece, e a busca ou os filtros ignoram os limites.

## Linhas dos workspaces

- **Status:** executando, aguarda entrada, atenção, concluído ou com falha.
- **Linha 1:** o título, quantos agentes estão em execução (subagentes incluídos) e a última atividade, cada um quando sua opção está ativada.
- **Agentes em execução:** toque no número para ver os agentes em execução do workspace, com os subagentes sob o agente principal, e abrir um.
- **Título da linha:** o título, o nome ou a branch do workspace.
- **Campos:** branch, projeto, pull request, verificações, alterações, serviços em execução e rótulos. Coloque cada um na linha 2 ou na linha 3, ou oculte-o. Linhas fixadas sempre mostram o projeto.
- **Pull requests:** número e estado, quando o host os fornece. Toque em um pull request com link para abri-lo no navegador.
- **Verificações:** com texto, só com ícone ou ocultas.
- **Serviços:** serviços em execução, com portas quando disponíveis.
- **Linhas curtas:** linhas vazias são recolhidas, então workspaces simples ocupam uma só linha.
- **Workspaces em segundo plano:** ocultos, a menos que você ative Mostrar espaços em segundo plano.

## Encontrar

- **Busca:** encontra por título, branch, projeto, rótulo e host. O campo de busca pode ser desativado em Preferências de exibição.
- **Filtros:** por host, projeto ou rótulo.
- **Ir para o atual:** traz de volta à vista o workspace aberto e expande o grupo dele, se necessário.
- **Ir para o mais recente:** traz à vista o workspace com a atividade mais recente.
- **Cabeçalhos fixos:** mantêm o grupo e o projeto atuais visíveis na web e no desktop.

## Agir

- **Menu do workspace:** copiar caminho ou branch, renomear, fixar, rótulos e arquivar com uma etapa de confirmação.
- **Menu do projeto:** novo workspace, copiar caminho, cor e ícone, mover para grupo e arquivar workspaces.
- **Menu do grupo:** editar, novo subgrupo, mover um subgrupo para outro grupo ou torná-lo grupo principal, recolher ou expandir todos os projetos e excluir.
- **Arquivamento em massa:** arquive vários workspaces de um projeto de uma vez, com seleções rápidas para concluídos, mesclados e ociosos. Workspaces em execução, aguardando entrada, fixados e abertos no momento, além dos que têm um pull request aberto ou em rascunho, não são selecionados por padrão.

## Acesso a dados

- Lê workspaces, projetos, agentes e hosts dos seus hosts Paseo conectados, incluindo detalhes de pull requests, verificações e serviços.
- Com os ícones de projeto do Paseo ativados, lê a imagem do ícone do projeto no host: a enviada nas configurações do projeto no Paseo ou um arquivo de ícone na pasta do projeto.
- Só altera um workspace (renomear, fixar, rótulos, arquivar) quando você escolhe essa ação.
- Grupos, ordem dos projetos, cores e ícones dos cabeçalhos, preferências de exibição e a ordem manual dos workspaces e dos fixados ficam salvos nas configurações do plugin no host Paseo e são compartilhados pelos dispositivos dele.
- Filtros e o estado recolhido ficam salvos em cada dispositivo.
- Não se comunica com nenhum serviço fora do Paseo. Os links de pull requests abrem no seu navegador.
