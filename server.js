import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import cors from 'cors';

const app = express();
const PORT = 3000;
const FILE_PATH = path.resolve('tarefas.json');

app.use(express.json());
app.use(cors());

// Função auxiliar para ler as tarefas do JSON
async function lerTarefas() {
  try {
    const data = await fs.readFile(FILE_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      await fs.writeFile(FILE_PATH, JSON.stringify([], null, 2));
      return [];
    }
    throw error;
  }
}

// Função auxiliar para salvar as tarefas no JSON
async function salvarTarefas(tarefas) {
  await fs.writeFile(FILE_PATH, JSON.stringify(tarefas, null, 2));
}

// 1. LISTAR E FILTRAR TAREFAS
// Suporta filtros via query string: /tarefas?categoria=Estudo&prioridade=Alta&concluida=false
app.get('/tarefas', async (req, res) => {
  try {
    let tarefas = await lerTarefas();
    const { categoria, prioridade, concluida } = req.query;

    if (categoria) {
      tarefas = tarefas.filter(t => t.categoria.toLowerCase() === categoria.toLowerCase());
    }
    if (prioridade) {
      tarefas = tarefas.filter(t => t.prioridade.toLowerCase() === prioridade.toLowerCase());
    }
    if (concluida !== undefined) {
      const isConcluida = concluida === 'true';
      tarefas = tarefas.filter(t => t.concluida === isConcluida);
    }

    res.json(tarefas);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao buscar tarefas.' });
  }
});

// 2. CADASTRAR UMA NOVA TAREFA
app.post('/tarefas', async (req, res) => {
  try {
    const { titulo, descricao, data, horario, categoria, prioridade } = req.body;

    if (!titulo || !data || !horario || !categoria || !prioridade) {
      return res.status(400).json({ erro: 'Campos obrigatórios: titulo, data, horario, categoria e prioridade.' });
    }

    const tarefas = await lerTarefas();

    const novaTarefa = {
      id: Date.now().toString(),
      titulo,
      descricao: descricao || '',
      data,
      horario,
      categoria,
      prioridade,
      concluida: false
    };

    tarefas.push(novaTarefa);
    await salvarTarefas(tarefas);

    res.status(201).json(novaTarefa);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao salvar tarefa.' });
  }
});

// 3. MARCAR TAREFA COMO CONCLUÍDA (OU ALTERAR STATUS)
app.patch('/tarefas/:id/concluir', async (req, res) => {
  try {
    const { id } = req.params;
    const tarefas = await lerTarefas();

    const index = tarefas.findIndex(t => t.id === id);
    if (index === -1) {
      return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    }

    tarefas[index].concluida = !tarefas[index].concluida; // Alterna entre concluída e pendente
    await salvarTarefas(tarefas);

    res.json(tarefas[index]);
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao atualizar tarefa.' });
  }
});

// 4. EXCLUIR UMA TAREFA
app.delete('/tarefas/:id', async (req, res) => {
  try {
    const { id } = req.params;
    let tarefas = await lerTarefas();

    const tarefaExiste = tarefas.some(t => t.id === id);
    if (!tarefaExiste) {
      return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    }

    tarefas = tarefas.filter(t => t.id !== id);
    await salvarTarefas(tarefas);

    res.status(200).json({ mensagem: 'Tarefa excluída com sucesso.' });
  } catch (error) {
    res.status(500).json({ erro: 'Erro ao excluir tarefa.' });
  }
});

// Inicialização do servidor
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});