const CHAVE = 'uberControle';

const padrao = {
  kmInicial: '',
  kmAtual: '',
  valorAbastecimento: 100,
  precoGasolina: 5.99,
  anotacao: '',
  abastecimentos: [],
  manutencoes: []
};

let dados = {};

function carregarDados() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE) || '{}');
    dados = { ...padrao, ...salvo };

    if (!Array.isArray(dados.abastecimentos)) dados.abastecimentos = [];
    if (!Array.isArray(dados.manutencoes)) dados.manutencoes = [];
  } catch (e) {
    dados = { ...padrao };
  }

  document.getElementById('kmInicial').value = dados.kmInicial;
  document.getElementById('kmAtual').value = dados.kmAtual;
  document.getElementById('anotacao').value = dados.anotacao;

  document.getElementById('valorAbastecido').value = dados.valorAbastecimento;
  document.getElementById('precoLitro').value = dados.precoGasolina;

  const hoje = dataHoje();
  document.getElementById('dataAbastecimento').value = hoje;
  document.getElementById('dataManutencao').value = hoje;

  atualizarTudo();
}

function salvarDados() {
  localStorage.setItem(CHAVE, JSON.stringify(dados));
}

function dataHoje() {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0')
  ].join('-');
}

function dinheiro(valor) {
  return Number(valor).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function formatarData(data) {
  if (!data) return '';
  const partes = data.split('-');
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function escapar(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, letra => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[letra]);
}

function atualizarTudo() {
  atualizarInicio();
  atualizarLitros();
  atualizarHistorico();
  atualizarConsumo();
  atualizarManutencoes();
}

function atualizarInicio() {
  const inicial = Number(dados.kmInicial);
  const atual = Number(dados.kmAtual);

  const valido = dados.kmInicial !== '' &&
    dados.kmAtual !== '' && atual >= inicial;

  const total = valido ? atual - inicial : 0;

  document.getElementById('totalKm').textContent =
    total.toLocaleString('pt-BR') + ' km';

  const ultimo = dados.abastecimentos[0];

  const valor = ultimo ? ultimo.valor : dados.valorAbastecimento;
  const preco = ultimo ? ultimo.preco : dados.precoGasolina;
  const litros = ultimo ? ultimo.litros : valor / preco;

  document.getElementById('valorAbastecimento').textContent =
    dinheiro(valor);

  document.getElementById('precoGasolina').textContent =
    dinheiro(preco);

  document.getElementById('litros').textContent =
    Number(litros).toFixed(2).replace('.', ',') + ' litros';

  const autonomia = litros / 10;
  const autonomiaMaxima = litros * 11;

  document.getElementById('autonomia').textContent =
    Math.round(autonomia) + ' – ' +
    Math.round(autonomiaMaxima) + ' km';
}

function atualizarLitros() {
  const valor = Number(document.getElementById('valorAbastecido').value);
  const preco = Number(document.getElementById('precoLitro').value);

  const litros = preco > 0 ? valor / preco : 0;

  document.getElementById('calculoLitros').textContent =
    litros.toFixed(2).replace('.', ',') + ' L';
}

document.getElementById('kmInicial').addEventListener('input', e => {
  dados.kmInicial = e.target.value;
  salvarDados();
  atualizarInicio();
});

document.getElementById('kmAtual').addEventListener('input', e => {
  dados.kmAtual = e.target.value;
  salvarDados();
  atualizarInicio();
});

document.getElementById('anotacao').addEventListener('input', e => {
  dados.anotacao = e.target.value;
  salvarDados();
});

document.getElementById('valorAbastecido').addEventListener('input', atualizarLitros);
document.getElementById('precoLitro').addEventListener('input', atualizarLitros);

function registrarAbastecimento() {
  const data = document.getElementById('dataAbastecimento').value;
  const km = Number(document.getElementById('kmAbastecimento').value);
  const valor = Number(document.getElementById('valorAbastecido').value);
  const preco = Number(document.getElementById('precoLitro').value);

  const mensagem = document.getElementById('mensagemCombustivel');

  if (!data || !km || valor <= 0 || preco <= 0) {
    mensagem.textContent = 'Preencha data, km, valor e preço corretamente.';
    return;
  }

  if (dados.abastecimentos.some(item => item.km === km)) {
    mensagem.textContent = 'Já existe um abastecimento nessa quilometragem.';
    return;
  }

  const anterior = [...dados.abastecimentos]
    .sort((a, b) => b.km - a.km)[0];

  if (anterior && km <= anterior.km) {
    mensagem.textContent = 'A quilometragem deve ser maior que a do registro anterior.';
    return;
  }

  const litros = valor / preco;

  dados.abastecimentos.push({
    data,
    km,
    valor,
    preco,
    litros
  });

  dados.abastecimentos.sort((a, b) => b.km - a.km);

  dados.valorAbastecimento = valor;
  dados.precoGasolina = preco;

  salvarDados();
  atualizarTudo();

  document.getElementById('kmAbastecimento').value = '';
  mensagem.textContent = 'Abastecimento salvo com sucesso!';

  document.getElementById('dataAbastecimento').value = dataHoje();
}

function atualizarHistorico() {
  const lista = document.getElementById('listaAbastecimentos');
  const registros = dados.abastecimentos;

  document.getElementById('totalAbastecimentos').textContent =
    registros.length + (registros.length === 1 ? ' registro' : ' registros');

  if (!registros.length) {
    lista.innerHTML = '<p class="vazio">Nenhum abastecimento registrado.</p>';
    return;
  }

  lista.innerHTML = registros.map((item, index) => `
    <div class="registro">
      <div class="registro-topo">
        <strong>${formatarData(item.data)}</strong>
        <span>${dinheiro(item.valor)}</span>
      </div>
      <p>Quilometragem: ${item.km.toLocaleString('pt-BR')} km</p>
      <p>Gasolina: ${Number(item.litros).toFixed(2)} litros</p>
      <p>Preço por litro: ${dinheiro(item.preco)}</p>
      <button onclick="excluirAbastecimento(${index})">Excluir registro</button>
    </div>
  `).join('');
}

function excluirAbastecimento(index) {
  if (!confirm('Deseja excluir este abastecimento?')) return;

  dados.abastecimentos.splice(index, 1);
  salvarDados();
  atualizarTudo();
}

function atualizarConsumo() {
  const mesAtual = dataHoje().slice(0, 7);

  const registrosMes = dados.abastecimentos.filter(
    item => item.data.slice(0, 7) === mesAtual
  );

  const gasto = registrosMes.reduce((soma, item) => soma + item.valor, 0);
  const litros = registrosMes.reduce((soma, item) => soma + item.litros, 0);

  document.getElementById('gastoMensal').textContent = dinheiro(gasto);

  document.getElementById('litrosMensais').textContent =
    litros.toFixed(2).replace('.', ',') + ' L';

  document.getElementById('quantidadeMensal').textContent =
    registrosMes.length;

  const ordenados = [...dados.abastecimentos].sort((a, b) => a.km - b.km);

  let distanciaTotal = 0;
  let litrosTotal = 0;

  for (let i = 1; i < ordenados.length; i++) {
    const distancia = ordenados[i].km - ordenados[i - 1].km;

    if (distancia > 0) {
      distanciaTotal += distancia;
      litrosTotal += ordenados[i].litros;
    }
  }

  const media = document.getElementById('mediaConsumo');

  if (ordenados.length < 2 || litrosTotal <= 0) {
    media.textContent = 'Aguardando registros';
  } else {
    media.textContent =
      (distanciaTotal / litrosTotal).toFixed(2).replace('.', ',') + ' km/L*';
  }
}

function registrarManutencao() {
  const tipo = document.getElementById('tipoManutencao').value;
  const data = document.getElementById('dataManutencao').value;
  const km = document.getElementById('kmManutencao').value;
  const obs = document.getElementById('obsManutencao').value;

  const mensagem = document.getElementById('mensagemCarro');

  if (!data || km === '' || Number(km) <= 0) {
    mensagem.textContent = 'Informe a data e a quilometragem.';
    return;
  }

  dados.manutencoes.unshift({ tipo, data, km: Number(km), obs });

  salvarDados();
  atualizarManutencoes();

  document.getElementById('kmManutencao').value = '';
  document.getElementById('obsManutencao').value = '';

  mensagem.textContent = 'Registro salvo com sucesso!';
}

function atualizarManutencoes() {
  const lista = document.getElementById('listaManutencoes');

  if (!dados.manutencoes.length) {
    lista.innerHTML = '<p class="vazio">Nenhum registro ainda.</p>';
    return;
  }

  lista.innerHTML = dados.manutencoes.map((item, index) => `
    <div class="registro">
      <div class="registro-topo">
        <strong>${escapar(item.tipo)}</strong>
      </div>
      <p>Data: ${formatarData(item.data)}</p>
      <p>Quilometragem: ${item.km.toLocaleString('pt-BR')} km</p>
      ${item.obs ? `<p>${escapar(item.obs)}</p>` : ''}
      <button onclick="excluirManutencao(${index})">Excluir registro</button>
    </div>
  `).join('');
}

function excluirManutencao(index) {
  if (!confirm('Deseja excluir esta manutenção?')) return;

  dados.manutencoes.splice(index, 1);
  salvarDados();
  atualizarManutencoes();
}

function navegar(tela) {
  document.querySelectorAll('.tela').forEach(item => {
    item.classList.remove('ativa');
  });

  document.getElementById('tela' + tela).classList.add('ativa');

  document.querySelectorAll('.rodape button').forEach(botao => {
    botao.classList.toggle('ativo', botao.dataset.tela === tela);
  });

  window.scrollTo(0, 0);
}

carregarDados();
