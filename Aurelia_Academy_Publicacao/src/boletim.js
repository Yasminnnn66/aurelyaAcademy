// Regras fictícias da academia. Resultado calculado, não armazenado.
export function mediaAcademica(nota1,nota2) {
  if (nota1==null || nota2==null) return null;
  return Math.round((Number(nota1)*100+Number(nota2)*100)/2)/100;
}

export function resultadoAcademico(media,frequencia,status) {
  if (status==='Trancada') return {titulo:'Não avaliada',classe:'pending',mensagem:'A matrícula está trancada. O resultado não é calculado enquanto os estudos estiverem suspensos.'};
  if (media===null || frequencia===null) return {titulo:'Aguardando avaliações',classe:'pending',mensagem:'O resultado será calculado após o lançamento das duas notas e da frequência.'};
  if (frequencia<75) return {titulo:'Reprovada',classe:'failed',mensagem:'A frequência está abaixo do mínimo de 75%.'};
  if (media>=7) return {titulo:'Aprovada',classe:'passed',mensagem:'A média e a frequência atendem aos critérios acadêmicos.'};
  if (media>=5) return {titulo:'Em exame',classe:'exam',mensagem:'A média está entre 5,0 e 6,99. A estudante precisa de uma avaliação complementar.'};
  return {titulo:'Reprovada',classe:'failed',mensagem:'A média está abaixo de 5,0.'};
}

// Guia temático de estudo, não comprovação de domínio de poderes.
const afinidades = {
  "vento": [
    "Magia dos ventos",
    "Canaliza correntes de ar, brisas e movimentos atmosféricos para criar efeitos de leveza e proteção.",
    "Sopro de Zephyr",
    "Direcionar uma corrente de ar com precisão.",
    "Véu das Brisas",
    "Formar uma cortina de vento para proteger pequenas áreas."
  ],
  "água": [
    "Magia das águas",
    "Manipula a água e suas formas para purificação, equilíbrio e defesa.",
    "Orvalho de Lúmen",
    "Reunir gotas de água em um fluxo controlado.",
    "Escudo de Maré",
    "Criar uma barreira líquida de curta duração."
  ],
  "fogo": [
    "Magia das chamas",
    "Canaliza calor e pequenas chamas com controle e respeito ao equilíbrio elemental.",
    "Centelha de Cindral",
    "Acender uma chama mágica controlada.",
    "Círculo de Brasas",
    "Delimitar uma área com calor mágico."
  ],
  "terra": [
    "Magia da terra",
    "Trabalha com solo, minerais e forças de sustentação.",
    "Raiz de Pedra",
    "Estabilizar pequenas estruturas de terra.",
    "Muralha de Cristal",
    "Concentrar minerais em uma barreira protetora."
  ],
  "plantas": [
    "Magia vegetal",
    "Cultiva e estimula o crescimento de plantas encantadas.",
    "Florescer Lunar",
    "Estimular a abertura de flores mágicas.",
    "Laço de Hera",
    "Conduzir o crescimento de trepadeiras."
  ],
  "raízes antigas": [
    "Magia das raízes",
    "Conecta a energia do solo às árvores e florestas ancestrais.",
    "Memória do Bosque",
    "Perceber sinais de energia em raízes antigas.",
    "Trama de Verdelume",
    "Entrelaçar raízes para sustentação."
  ],
  "constelações": [
    "Magia das constelações",
    "Interpreta padrões celestes e utiliza a energia simbólica das estrelas.",
    "Mapa de Astralis",
    "Traçar constelações para orientação.",
    "Fio Estelar",
    "Canalizar luz celeste em um caminho luminoso."
  ],
  "luz das estrelas": [
    "Magia estelar",
    "Concentra o brilho das estrelas em encantamentos de orientação e iluminação.",
    "Lume Estelar",
    "Criar um ponto de luz mágica.",
    "Coroa de Astralis",
    "Distribuir pequenos focos de luz ao redor da conjuradora."
  ],
  "luz": [
    "Magia luminosa",
    "Canaliza luz para iluminar, revelar símbolos e auxiliar encantamentos.",
    "Aurora de Lúmen",
    "Iluminar um ambiente com brilho suave.",
    "Prisma Encantado",
    "Separar a luz em cores mágicas."
  ],
  "elixires": [
    "Magia dos elixires",
    "Combina essências e ingredientes fictícios para elaborar poções encantadas.",
    "Elixir do Orvalho",
    "Estudar a combinação de essências vegetais.",
    "Essência Lunar",
    "Praticar a estabilização de uma poção mágica."
  ],
  "essências": [
    "Magia das essências",
    "Estuda a energia mágica presente em flores, cristais e ingredientes encantados.",
    "Destilação Astral",
    "Separar essências em exercícios de alquimia.",
    "Gota de Lúmen",
    "Concentrar a luminosidade de uma essência fictícia."
  ],
  "runas antigas": [
    "Magia rúnica",
    "Interpreta símbolos e inscrições para compreender encantamentos ancestrais.",
    "Selo de Aurelia",
    "Traçar um símbolo de proteção.",
    "Eco do Grimório",
    "Interpretar uma inscrição mágica antiga."
  ],
  "escudos mágicos": [
    "Magia de proteção",
    "Estuda barreiras encantadas para preservar criaturas, lugares e portais.",
    "Escudo de Aurelia",
    "Criar uma barreira mágica defensiva.",
    "Círculo das Guardiãs",
    "Delimitar um espaço protegido."
  ],
  "proteção de portais": [
    "Magia dos portais",
    "Estuda a estabilidade das passagens mágicas e a proteção dos reinos.",
    "Selo do Limiar",
    "Proteger a entrada de uma passagem encantada.",
    "Vigília dos Reinos",
    "Reconhecer sinais de instabilidade em portais."
  ]
};
const trilhas = {
  "botânica encantada": [
    "Herbologia lunar",
    "Cultivo de plantas encantadas",
    "Equilíbrio das florestas"
  ],
  "domínio elemental": [
    "Controle dos elementos",
    "Canalização de energia",
    "Equilíbrio elemental"
  ],
  "magia astral": [
    "Cartografia celeste",
    "Ciclos lunares",
    "Encantamentos estelares"
  ],
  "alquimia e poções": [
    "Identificação de essências",
    "Preparo de poções fictícias",
    "Estabilidade de elixires"
  ],
  "encantamentos antigos": [
    "Leitura de grimórios",
    "Runas e selos mágicos",
    "Conjuração de encantamentos"
  ],
  "guardiãs dos reinos": [
    "Barreiras protetoras",
    "Estabilidade dos portais",
    "Proteção das criaturas"
  ]
};

export function perfilMagico(afinidade,curso) {
  const chave=String(afinidade??'').trim().toLocaleLowerCase('pt-BR');
  const nomeCurso=String(curso??'').trim().toLocaleLowerCase('pt-BR');
  const perfil=Object.hasOwn(afinidades,chave)?afinidades[chave]:null;
  return {perfil, trilha:Object.hasOwn(trilhas,nomeCurso)?trilhas[nomeCurso]:[]};
}
