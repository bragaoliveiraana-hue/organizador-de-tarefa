// script.js

const form = document.getElementById('form-tarefa');
const mensagemErro = document.getElementById('mensagem-erro');
const listaTarefasEl = document.getElementById('lista-tarefas');
const filtroStatus = document.getElementById('filtro-status');
const filtroCategoria = document.getElementById('filtro-categoria');

let todasAsTarefas = []; // guarda a última lista recebida do servidor

// ---------- Carregar tarefas ----------

async function carregarTarefas() {
  try {
    const resposta = await fetch('/tarefas');
    const tarefas = await resposta.json();
    todasAsTarefas = tarefas;
    renderizarTarefas();
  } catch (erro) {
    listaTarefasEl.innerHTML = '<p class="vazio">Não foi possível carregar as tarefas.</p>';
  }
}

// ---------- Cadastrar tarefa ----------

form.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  mensagemErro.textContent = '';

  const novaTarefa = {
    titulo: document.getElementById('titulo').value,
    descricao: document.getElementById('descricao').value,
    data: document.getElementById('data').value,
    horario: document.getElementById('horario').value,
    categoria: document.getElementById('categoria').value,
    prioridade: document.getElementById('prioridade').value
  };

  try {
    const resposta = await fetch('/tarefas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(novaTarefa)
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      mensagemErro.textContent = dados.erro || 'Não foi possível adicionar a tarefa.';
      return;
    }

    form.reset();
    await carregarTarefas();
  } catch (erro) {
    mensagemErro.textContent = 'Erro ao conectar com o servidor.';
  }
});

// ---------- Concluir tarefa ----------

async function concluirTarefa(id) {
  try {
    await fetch(`/tarefas/${id}`, { method: 'PUT' });
    await carregarTarefas();
  } catch (erro) {
    alert('Não foi possível concluir a tarefa.');
  }
}

// ---------- Excluir tarefa ----------

async function excluirTarefa(id) {
  const confirmar = confirm('Deseja realmente excluir esta tarefa?');
  if (!confirmar) return;

  try {
    await fetch(`/tarefas/${id}`, { method: 'DELETE' });
    await carregarTarefas();
  } catch (erro) {
    alert('Não foi possível excluir a tarefa.');
  }
}

// ---------- Filtros ----------

filtroStatus.addEventListener('change', renderizarTarefas);
filtroCategoria.addEventListener('change', renderizarTarefas);

function aplicarFiltros(tarefas) {
  const status = filtroStatus.value;
  const categoria = filtroCategoria.value;

  return tarefas.filter((tarefa) => {
    const passaStatus =
      status === 'todas' ||
      (status === 'pendentes' && !tarefa.concluida) ||
      (status === 'concluidas' && tarefa.concluida);

    const passaCategoria = categoria === 'todas' || tarefa.categoria === categoria;

    return passaStatus && passaCategoria;
  });
}

// ---------- Ordenação por data/horário ----------

function ordenarPorData(tarefas) {
  return [...tarefas].sort((a, b) => {
    const dataHoraA = new Date(`${a.data}T${a.horario || '00:00'}`);
    const dataHoraB = new Date(`${b.data}T${b.horario || '00:00'}`);
    return dataHoraA - dataHoraB;
  });
}

// ---------- Renderização ----------

function formatarData(dataISO) {
  const [ano, mes, dia] = dataISO.split('-');
  return `${dia}/${mes}/${ano}`;
}

function renderizarTarefas() {
  const filtradas = aplicarFiltros(todasAsTarefas);
  const ordenadas = ordenarPorData(filtradas);

  if (ordenadas.length === 0) {
    listaTarefasEl.innerHTML = '<p class="vazio">Nenhuma tarefa encontrada.</p>';
    return;
  }

  listaTarefasEl.innerHTML = ordenadas
    .map((tarefa) => {
      const statusTexto = tarefa.concluida ? 'Concluída' : 'Pendente';

      return `
        <article class="tarefa prioridade-${tarefa.prioridade} ${tarefa.concluida ? 'concluida' : ''}">
          <div class="tarefa-conteudo">
            <h3 class="tarefa-titulo">${tarefa.titulo}</h3>
            ${tarefa.descricao ? `<p class="tarefa-descricao">${tarefa.descricao}</p>` : ''}
            <div class="tarefa-meta">
              <span> ${formatarData(tarefa.data)}${tarefa.horario ? ' - ' + tarefa.horario : ''}</span>
              <span ${tarefa.categoria}</span>
              <span class="etiqueta-prioridade ${tarefa.prioridade}">${tarefa.prioridade}</span>
              <span class="etiqueta-status">Status: ${statusTexto}</span>
            </div>
          </div>
          <div class="tarefa-acoes">
            ${!tarefa.concluida ? `<button class="botao-concluir" onclick="concluirTarefa(${tarefa.id})">Concluir</button>` : ''}
            <button class="botao-excluir" onclick="excluirTarefa(${tarefa.id})">Excluir</button>
          </div>
        </article>
      `;
    })
    .join('');
}

// ---------- Início ----------

carregarTarefas();