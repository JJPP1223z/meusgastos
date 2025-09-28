const form = document.getElementById('gastoForm');
const tabela = document.getElementById('tabelaGastos').getElementsByTagName('tbody')[0];
let gastosGlobais = [], editarId = null, graficoPizza, graficoBarras;

const categoriasDetalhadas = [
    {categoria:'Alimentação', sub:['Restaurantes','Delivery','Supermercado','Bebidas'], keywords:['pizza','restaurante','lanche','jantar','almoco','cafe','mercado','feira','padaria','supermercado','bebida','bar']},
    {categoria:'Transporte', sub:['Transporte Público','Particular','Combustível','Manutenção'], keywords:['uber','bus','metrô','metro','passagem','taxi','gasolina','diesel','oficina','manutenção','pneu']},
    {categoria:'Lazer', sub:['Entretenimento','Streaming','Viagem','Hobbies'], keywords:['cinema','jogo','teatro','show','netflix','prime','disney','spotify','viagem','hotel','passagens','hobby','parque','clube','festa','bar']},
    {categoria:'Saúde', sub:['Medicamentos','Consultas','Academia/Fitness','Plano de Saúde'], keywords:['remédio','farmacia','farmácia','medico','médico','dentista','psicologo','academia','personal','esporte','plano de saúde','seguro saúde']},
    {categoria:'Educação', sub:['Cursos/Aulas','Instituições','Materiais'], keywords:['curso','workshop','palestra','faculdade','escola','livro','caderno','caneta','material escolar']},
    {categoria:'Moradia', sub:['Aluguel/Condomínio','Contas','Manutenção/Reforma'], keywords:['aluguel','condominio','condomínio','luz','agua','água','gás','gas','internet','manutenção','conserto','reparo']},
    {categoria:'Compras/Vestuario', sub:['Roupas/Acessórios','Eletrônicos','Supermercado/Utensílios'], keywords:['roupa','sapato','acessorio','eletronico','celular','computador','gadget','utensilio','limpeza']},
    {categoria:'Serviços/Assinaturas', sub:['Apps/Software','Serviços Gerais'], keywords:['app','software','assinatura','limpeza','lavanderia']},
    {categoria:'Outros', sub:['Outros'], keywords:[]}
];

function definirCategoriaSub(descricao){
    descricao = descricao.toLowerCase();
    for(let cat of categoriasDetalhadas){
        for(let k of cat.keywords){
            if(descricao.includes(k)) return {categoria: cat.categoria, sub: cat.sub[0]};
        }
    }
    return {categoria:'Outros', sub:'Outros'};
}

function mostrarToast(msg, cor='#03dac6'){
    const toast = document.getElementById('toast');
    toast.style.backgroundColor = cor;
    toast.innerText = msg;
    toast.style.display = 'block';
    setTimeout(()=>{ toast.style.display = 'none'; }, 2500);
}

window.addEventListener('DOMContentLoaded', ()=>{
    const dataInput = document.getElementById('data');
    const hoje = new Date();
    const dia = String(hoje.getDate()).padStart(2,'0');
    const mes = String(hoje.getMonth()+1).padStart(2,'0');
    const ano = hoje.getFullYear();
    dataInput.value = `${ano}-${mes}-${dia}`;
});

form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const descricao = document.getElementById('descricao').value;
    const valor = parseFloat(document.getElementById('valor').value);
    const data = document.getElementById('data').value;
    const {categoria, sub} = definirCategoriaSub(descricao);

    if(editarId){
        await fetch(`/update/${editarId}`, {
            method:'PUT',
            headers:{'Content-Type':'application/json'},
            body: JSON.stringify({descricao, valor, categoria, sub, data})
        });
        mostrarToast('Gasto atualizado!');
        editarId = null;
    } else {
        await fetch(`/add`, {
            method:'POST',
            headers:{'Content-Type':'application/json'},
            body: JSON.stringify({descricao, valor, categoria, sub, data})
        });
        mostrarToast('Gasto adicionado!');
    }

    form.reset();
    document.getElementById('data').value = new Date().toISOString().slice(0,10);
    carregarGastos();
});

function filtrarPorPeriodo(gastos){
    const filtro = document.getElementById('filtroPeriodo').value;
    if(filtro==='mes'){
        const hoje = new Date();
        return gastos.filter(g=>{
            const data = new Date(g.data);
            return data.getMonth() === hoje.getMonth() && data.getFullYear() === hoje.getFullYear();
        });
    }
    return gastos;
}

function atualizarResumo(gastos){
    const total = gastos.reduce((acc,g)=>acc+g.valor,0);
    const media = gastos.length ? total/gastos.length : 0;
    const maior = gastos.length ? Math.max(...gastos.map(g=>g.valor)) : 0;
    document.getElementById('totalGasto').innerText = `R$ ${total.toFixed(2)}`;
    document.getElementById('mediaGasto').innerText = `R$ ${media.toFixed(2)}`;
    document.getElementById('maiorGasto').innerText = `R$ ${maior.toFixed(2)}`;
}

function atualizarGraficos(gastos){
    const categorias = {};
    gastos.forEach(g=>{
        const cat = g.categoria || 'Outros';
        categorias[cat] = (categorias[cat] || 0) + g.valor;
    });
    const labels = Object.keys(categorias);
    const valores = Object.values(categorias);
    const cores = ['#6200ea','#03dac6','#bb86fc','#03a9f4','#ff0266','#ffab00','#ff5722','#4caf50','#795548'];

    if(graficoPizza) graficoPizza.destroy();
    graficoPizza = new Chart(document.getElementById('graficoPizza').getContext('2d'),{
        type:'pie',
        data:{labels,datasets:[{data:valores, backgroundColor: cores}]},
        options:{plugins:{legend:{labels:{color:'#fff'}}, datalabels:{color:'#fff', formatter:(v,ctx)=>{let t=ctx.chart.data.datasets[0].data.reduce((a,b)=>a+b,0);return (v/t*100).toFixed(1)+'%';}}}},
        plugins:[ChartDataLabels]
    });

    if(graficoBarras) graficoBarras.destroy();
    graficoBarras = new Chart(document.getElementById('graficoBarras').getContext('2d'),{
        type:'bar',
        data:{labels,datasets:[{label:'Gastos por Categoria', data:valores, backgroundColor: cores}]},
        options:{plugins:{legend:{display:false}}, scales:{y:{beginAtZero:true}}}
    });
}

function renderizarTabela(gastos){
    tabela.innerHTML = '';
    gastos.forEach(g=>{
        const row = tabela.insertRow();
        row.insertCell(0).innerText = g.descricao || '';
        row.insertCell(1).innerText = g.categoria || 'Outros';
        row.insertCell(2).innerText = g.sub || 'Outros';
        row.insertCell(3).innerText = g.valor.toFixed(2) || '0.00';
        row.insertCell(4).innerText = g.data || '';

        const editarCell = row.insertCell(5);
        const excluirCell = row.insertCell(6);

        const btnEditar = document.createElement('button');
        btnEditar.innerText = 'Editar';
        btnEditar.style.backgroundColor = '#03dac6';
        btnEditar.style.color = '#000';
        btnEditar.style.marginRight = '5px';
        btnEditar.onclick = ()=>{
            document.getElementById('descricao').value = g.descricao;
            document.getElementById('valor').value = g.valor;
            document.getElementById('data').value = g.data;
            editarId = g.id;
        };

        const btnExcluir = document.createElement('button');
        btnExcluir.innerText = 'Excluir';
        btnExcluir.style.backgroundColor = '#ff0266';
        btnExcluir.style.color = '#fff';
        btnExcluir.onclick = async ()=>{
            if(confirm('Deseja realmente excluir este gasto?')){
                await fetch(`/delete/${g.id}`,{method:'DELETE'});
                mostrarToast('Gasto excluído!','#ff0266');
                carregarGastos();
            }
        };

        editarCell.appendChild(btnEditar);
        excluirCell.appendChild(btnExcluir);
    });
}

async function carregarGastos(){
    const resp = await fetch(`/get`);
    gastosGlobais = await resp.json();
    let filtrados = filtrarPorPeriodo(gastosGlobais);
    atualizarResumo(filtrados);
    atualizarGraficos(filtrados);
    renderizarTabela(filtrados);
}

carregarGastos();

document.getElementById('pesquisaInput').addEventListener('input', ()=>{
    let termo = document.getElementById('pesquisaInput').value.toLowerCase();
    let filtrados = filtrarPorPeriodo(gastosGlobais).filter(g=> g.descricao.toLowerCase().includes(termo) || g.categoria.toLowerCase().includes(termo));
    atualizarResumo(filtrados);
    atualizarGraficos(filtrados);
    renderizarTabela(filtrados);
});

document.getElementById('filtroPeriodo').addEventListener('change', ()=>{
    let filtrados = filtrarPorPeriodo(gastosGlobais);
    atualizarResumo(filtrados);
    atualizarGraficos(filtrados);
    renderizarTabela(filtrados);
});
