// Regras do Planejador do Mestrado PPGES.
// Edite o objeto abaixo (é JSON válido) ou use a tela "Regras" do app e baixe um novo arquivo.
// Este formato funciona tanto no GitHub Pages quanto abrindo o index.html direto do computador.
window.REGRAS_PPGES = {
  "formato": "planejador-ppges-regras",
  "versao": "2026-12-04",
  "descricao": "Regimento PPGES v4.0, IN II (14/03/2026), IN III (em revisão), IN IV, IN VI e IN IX",
  "programa": {
    "nome": "Mestrado Profissional em Engenharia de Software",
    "sigla": "PPGES",
    "instituicao": ""
  },
  "creditosTotais": 24,
  "duracaoMaxSemestres": 4,
  "fonteDuracao": "Regimento, Art. 11 (12 a 24 meses)",
  "grupos": [
    {
      "id": "I",
      "nome": "Computação"
    },
    {
      "id": "II",
      "nome": "Engenharia de Software"
    },
    {
      "id": "III",
      "nome": "Grupo III"
    },
    {
      "id": "IV",
      "nome": "Grupo IV"
    }
  ],
  "disciplinas": {
    "minimoTotal": 12,
    "fonteMinimoTotal": "Regimento, Art. 12 §1º e Art. 19, I; IN II, Seção I, 1 (i a iii)",
    "minimosPorGrupo": {
      "I": 4,
      "II": 4
    },
    "fonteMinimosPorGrupo": "IN II, Seção I, 1 (i e ii)",
    "aproveitamentoMax": 24,
    "fonteAproveitamento": "IN VI, Arts. 2º e 3º",
    "grupoOutras": "IV"
  },
  "catalogo": [
    {
      "id": "AL5129",
      "codigo": "AL5129",
      "nome": "Computação em Nuvem",
      "creditos": 6,
      "grupo": "I",
      "ementa": ""
    },
    {
      "id": "AL5082",
      "codigo": "AL5082",
      "nome": "Otimização e Complexidade de Algoritmos",
      "creditos": 4,
      "grupo": "I",
      "ementa": "Notação assintótica; recorrências; algoritmos de ordenação (mergesort, quicksort, heapsort e ordenação em tempo linear); programação dinâmica; algoritmos em grafos; complexidade computacional."
    },
    {
      "id": "AL5088",
      "codigo": "AL5088",
      "nome": "Programabilidade de Infraestruturas de Rede",
      "creditos": 4,
      "grupo": "I",
      "ementa": "Redes definidas por software; funções de rede virtualizadas; programabilidade dos planos de controle e de dados."
    },
    {
      "id": "AL5087",
      "codigo": "AL5087",
      "nome": "Projeto e Desenvolvimento de Programas Paralelos",
      "creditos": 4,
      "grupo": "I",
      "ementa": "Arquiteturas paralelas; projeto de programas paralelos; programação com memória compartilhada e distribuída; análise de desempenho."
    },
    {
      "id": "AL5086",
      "codigo": "AL5086",
      "nome": "Segurança de Sistemas",
      "creditos": 4,
      "grupo": "I",
      "ementa": "Ameaças e ataques; criptografia; comunicação segura; autenticação; defesa em profundidade; sistemas operacionais seguros."
    },
    {
      "id": "AL2267",
      "codigo": "AL2267",
      "nome": "Gerenciamento de Recursos Computacionais",
      "creditos": 4,
      "grupo": "I",
      "ementa": "Modelagem de recursos computacionais e de cargas de trabalho; projeto e avaliação de políticas de gerenciamento de recursos."
    },
    {
      "id": "AL5084",
      "codigo": "AL5084",
      "nome": "Desenvolvimento de Software",
      "creditos": 4,
      "grupo": "II",
      "ementa": "Engenharia de requisitos; análise e projeto; técnicas de programação; teste e depuração."
    },
    {
      "id": "AL5094",
      "codigo": "AL5094",
      "nome": "Engenharia de Software Aplicada a Sistemas Embarcados",
      "creditos": 4,
      "grupo": "II",
      "ementa": "Sistemas embarcados; requisitos não funcionais; análise e projeto; desenvolvimento baseado em componentes; sistemas operacionais embarcados."
    },
    {
      "id": "AL2244",
      "codigo": "AL2244",
      "nome": "Engenharia de Software Seguro",
      "creditos": 4,
      "grupo": "II",
      "ementa": ""
    },
    {
      "id": "AL5092",
      "codigo": "AL5092",
      "nome": "Interação Humano-Computador no Desenvolvimento de Software",
      "creditos": 4,
      "grupo": "II",
      "ementa": "Fundamentos de IHC; qualidade de uso; design e avaliação de interfaces; integração entre Engenharia de Software e IHC; requisitos de usuário."
    },
    {
      "id": "AL5155",
      "codigo": "AL5155",
      "nome": "Laboratório de Projetos de Engenharia de Software Inteligente",
      "creditos": 4,
      "grupo": "II",
      "ementa": "Ambientes de desenvolvimento; algoritmos inteligentes; planejamento e execução de projetos de engenharia de software inteligente."
    },
    {
      "id": "AL5089",
      "codigo": "AL5089",
      "nome": "Modelagem de Software",
      "creditos": 4,
      "grupo": "II",
      "ementa": "Técnicas e métodos de modelagem; modelagem de sistemas de informação; padrões; projeto prático."
    },
    {
      "id": "AL5165",
      "codigo": "AL5165",
      "nome": "Técnicas de Leitura de Artefatos de Software",
      "creditos": 2,
      "grupo": "II",
      "ementa": "Conceitos de verificação e validação; técnicas de leitura de artefatos de software."
    },
    {
      "id": "AL5126",
      "codigo": "AL5126",
      "nome": "Tópicos em Engenharia de Requisitos",
      "creditos": 4,
      "grupo": "II",
      "ementa": "Elicitação, análise, especificação e validação de requisitos; requisitos em métodos ágeis; qualidade de requisitos; gerência e rastreabilidade."
    },
    {
      "id": "AL5085",
      "codigo": "AL5085",
      "nome": "Verificação e Validação de Software",
      "creditos": 4,
      "grupo": "II",
      "ementa": "Conceitos de verificação e validação; inspeções e revisões; teste de software."
    },
    {
      "id": "AL5170",
      "codigo": "AL5170",
      "nome": "Introdução à Ciência de Dados",
      "creditos": 4,
      "grupo": "II",
      "ementa": "Ciclo de vida dos dados; coleta, preparação e análise; análise exploratória e visualização; estatística aplicada; ferramentas; aplicações."
    },
    {
      "id": "AL5171",
      "codigo": "AL5171",
      "nome": "Laboratório de Engenharia de Artefatos de Software",
      "creditos": 4,
      "grupo": "II",
      "ementa": "Ciclo de vida de artefatos; reprodutibilidade; documentação e empacotamento; ambientes virtuais e repositórios; preparação para avaliação de artefatos em eventos."
    },
    {
      "id": "ES-ADVERSARIAL",
      "codigo": "",
      "nome": "Engenharia de Software Adversarial",
      "creditos": 4,
      "grupo": "II",
      "observacao": "Sem código na IN II",
      "ementa": "Sistemas adversariais; ameaças e superfícies de ataque; IA generativa no ciclo de vida do software; observabilidade; explicabilidade; governança; limites éticos."
    },
    {
      "id": "AL5083",
      "codigo": "AL5083",
      "nome": "Engenharia de Software Experimental",
      "creditos": 4,
      "grupo": "III",
      "ementa": "Introdução à Engenharia de Software Experimental. Experimentos em Engenharia de Software. Revisões Sistemáticas. Surveys (pesquisas de opinião). Estudos de Caso."
    },
    {
      "id": "AL5157",
      "codigo": "AL5157",
      "nome": "Laboratório de Análise Crítica, Escrita e Revisão de Artigos",
      "creditos": 4,
      "grupo": "III",
      "ementa": ""
    },
    {
      "id": "AL5091",
      "codigo": "AL5091",
      "nome": "Aprendizagem de Máquina Aplicada à Engenharia de Software",
      "creditos": 2,
      "grupo": "IV",
      "ementa": "Regressão; redes neurais; árvores de decisão; lógica nebulosa; metaheurísticas; agrupamento."
    },
    {
      "id": "AL5164",
      "codigo": "AL5164",
      "nome": "Engenharia de Sistemas de Detecção de Intrusões",
      "creditos": 4,
      "grupo": "IV",
      "ementa": "Fundamentos de cibersegurança; ameaças; arquitetura de sistemas de detecção de intrusões; detecção e resposta; otimização; IA explicável aplicada a intrusões."
    },
    {
      "id": "AL5090",
      "codigo": "AL5090",
      "nome": "Engenharia de Software Orientada a Agentes",
      "creditos": 4,
      "grupo": "IV",
      "ementa": "Agentes e sistemas multiagentes; engenharia de software orientada a agentes (AOSE); linguagens de modelagem e metodologias AOSE."
    },
    {
      "id": "AL5127",
      "codigo": "AL5127",
      "nome": "Laboratório de Engenharia de Software Aplicada em Negócios I",
      "creditos": 4,
      "grupo": "IV",
      "ementa": ""
    },
    {
      "id": "AL5128",
      "codigo": "AL5128",
      "nome": "Laboratório de Engenharia de Software Aplicada em Negócios II",
      "creditos": 4,
      "grupo": "IV",
      "ementa": ""
    },
    {
      "id": "AL5162",
      "codigo": "AL5162",
      "nome": "Laboratório de Inteligência Artificial Aplicada",
      "creditos": 4,
      "grupo": "IV",
      "ementa": "Conjuntos de dados; engenharia de características; pipelines de IA; planejamento e execução de projetos de IA aplicada."
    },
    {
      "id": "AL5130-DESEMPENHO",
      "codigo": "AL5130",
      "nome": "Laboratório de Avaliação de Desempenho",
      "creditos": 4,
      "grupo": "IV",
      "observacao": "Código AL5130 repetido na IN II",
      "ementa": "Repetibilidade e reprodutibilidade; análise crítica de dados de desempenho; planejamento e documentação de avaliações; ética; ferramentas."
    },
    {
      "id": "AL5093",
      "codigo": "AL5093",
      "nome": "Processamento de Linguagem Natural Aplicado à Engenharia de Software",
      "creditos": 2,
      "grupo": "IV",
      "ementa": "Métodos estatísticos para PLN; aprendizado com redes neurais e aprendizado profundo; aplicações a artefatos de engenharia de software."
    },
    {
      "id": "AL5130-PROFUNDO",
      "codigo": "AL5130",
      "nome": "Tópicos em Aprendizado Profundo",
      "creditos": 2,
      "grupo": "IV",
      "observacao": "Código AL5130 repetido na IN II",
      "ementa": ""
    }
  ],
  "estagio": {
    "nome": "Estágio Supervisionado de Docência",
    "min": 1,
    "max": 4,
    "fonte": "Regimento, Art. 19, II; IN II, Seção I, 1, iv",
    "permiteDispensa": true,
    "fonteDispensa": "IN VI, Art. 5º (experiência didática prévia no ensino superior)"
  },
  "seminario": {
    "nome": "Seminário de Andamento",
    "min": 1,
    "max": 4,
    "maxEdicoes": 4,
    "horasPorCredito": 15,
    "fonte": "Regimento, Art. 19, VIII; IN II, Seção I, 1, v; IN IX, itens 4 a 6"
  },
  "producao": {
    "maxCreditos": 12,
    "fonte": "IN III, item 7",
    "observacao": "O Anexo I da IN III (categorias e pontuação) não foi publicado. Os grupos e tipos abaixo são um exemplo editável.",
    "grupos": [
      {
        "id": "cientifica",
        "nome": "Produção científica",
        "maxCreditos": null,
        "fonte": "IN III, itens 1 a 3",
        "tipos": [
          {
            "id": "artigo-periodico",
            "nome": "Artigo em periódico",
            "qualis": true,
            "contaPublicacao": true,
            "maxItens": null,
            "maxCreditos": null,
            "creditos": {
              "modo": "editavel",
              "padrao": 4,
              "min": 1,
              "max": 12
            }
          },
          {
            "id": "artigo-evento",
            "nome": "Artigo em evento (anais)",
            "qualis": true,
            "contaPublicacao": true,
            "maxItens": null,
            "maxCreditos": null,
            "creditos": {
              "modo": "editavel",
              "padrao": 2,
              "min": 1,
              "max": 12
            }
          }
        ]
      },
      {
        "id": "tecnologica",
        "nome": "Produção tecnológica",
        "maxCreditos": 4,
        "fonte": "IN III, item 4 e item 5, parágrafo único (1 por categoria, até 4 créditos)",
        "tipos": [
          {
            "id": "software",
            "nome": "Software / aplicativo",
            "maxItens": 1,
            "maxCreditos": null,
            "creditos": {
              "modo": "editavel",
              "padrao": 2,
              "min": 1,
              "max": 4
            }
          },
          {
            "id": "patente",
            "nome": "Patente / registro de software",
            "maxItens": 1,
            "maxCreditos": null,
            "creditos": {
              "modo": "editavel",
              "padrao": 2,
              "min": 1,
              "max": 4
            }
          },
          {
            "id": "relatorio-tecnico",
            "nome": "Relatório técnico conclusivo",
            "maxItens": 1,
            "maxCreditos": null,
            "creditos": {
              "modo": "fixo",
              "valor": 1
            }
          },
          {
            "id": "material-didatico",
            "nome": "Material didático / curso de formação",
            "maxItens": 1,
            "maxCreditos": null,
            "creditos": {
              "modo": "fixo",
              "valor": 1
            }
          },
          {
            "id": "produto-processo",
            "nome": "Produto, processo ou serviço técnico",
            "maxItens": 1,
            "maxCreditos": null,
            "creditos": {
              "modo": "editavel",
              "padrao": 2,
              "min": 1,
              "max": 4
            }
          }
        ]
      },
      {
        "id": "engajamento",
        "nome": "Outros engajamentos",
        "maxCreditos": 2,
        "fonte": "Exemplo, sem previsão expressa nas INs",
        "tipos": [
          {
            "id": "representacao-discente",
            "nome": "Representação discente",
            "maxItens": 1,
            "maxCreditos": null,
            "creditos": {
              "modo": "fixo",
              "valor": 1
            }
          },
          {
            "id": "organizacao-evento",
            "nome": "Organização de evento científico",
            "maxItens": 2,
            "maxCreditos": null,
            "creditos": {
              "modo": "fixo",
              "valor": 1
            }
          }
        ]
      }
    ]
  },
  "qualis": {
    "niveis": [
      "A1",
      "A2",
      "A3",
      "A4",
      "A5",
      "A6",
      "A7",
      "A8",
      "B1",
      "B2",
      "B3",
      "B4",
      "C",
      "Sem Qualis"
    ],
    "superiores": [
      "A1",
      "A2",
      "A3",
      "A4"
    ],
    "fonteSuperiores": "IN IV, item 7, VI (\"4 níveis superiores\" interpretado como A1 a A4)"
  },
  "requisitoPublicacao": {
    "nome": "Publicação para a defesa",
    "fonte": "IN IV, item 7, VI; Regimento, Art. 19, VII",
    "descricao": "Artigo com o orientador, em veículo Qualis A1 a A4, como primeiro autor; ou produção tecnológica considerada relevante pelo orientador e aprovada pelo Conselho."
  },
  "requisitos": [
    {
      "id": "proficiencia",
      "nome": "Exame de proficiência em língua estrangeira",
      "fonte": "Regimento, Art. 19, III"
    },
    {
      "id": "qualificacao",
      "nome": "Defesa de qualificação aprovada",
      "fonte": "Regimento, Art. 19, IV; IN IV, Seção I"
    },
    {
      "id": "defesa",
      "nome": "Defesa de dissertação aprovada",
      "fonte": "Regimento, Art. 19, V; IN IV"
    },
    {
      "id": "volume",
      "nome": "Entrega do volume final da dissertação",
      "fonte": "Regimento, Art. 19, VI e Art. 21"
    }
  ],
  "situacoes": {
    "disciplina": [
      {
        "id": "planejada",
        "nome": "Planejada",
        "concluida": false,
        "conta": true
      },
      {
        "id": "cursando",
        "nome": "Cursando",
        "concluida": false,
        "conta": true
      },
      {
        "id": "aprovada",
        "nome": "Aprovada",
        "concluida": true,
        "conta": true
      },
      {
        "id": "aproveitada",
        "nome": "Aproveitada",
        "concluida": true,
        "conta": true,
        "aproveitamento": true
      },
      {
        "id": "reprovada",
        "nome": "Reprovada / cancelada",
        "concluida": false,
        "conta": false
      }
    ],
    "atividade": [
      {
        "id": "planejada",
        "nome": "Planejada",
        "concluida": false,
        "conta": true
      },
      {
        "id": "andamento",
        "nome": "Em andamento",
        "concluida": false,
        "conta": true
      },
      {
        "id": "concluida",
        "nome": "Concluída",
        "concluida": true,
        "conta": true
      },
      {
        "id": "dispensada",
        "nome": "Dispensada",
        "concluida": true,
        "conta": true,
        "dispensa": true
      }
    ],
    "producao": [
      {
        "id": "planejada",
        "nome": "Planejada",
        "concluida": false,
        "conta": true,
        "publicada": false
      },
      {
        "id": "submetida",
        "nome": "Submetida",
        "concluida": false,
        "conta": true,
        "publicada": false
      },
      {
        "id": "aceita",
        "nome": "Aceita / publicada",
        "concluida": false,
        "conta": true,
        "publicada": true
      },
      {
        "id": "validada",
        "nome": "Créditos validados",
        "concluida": true,
        "conta": true,
        "publicada": true
      }
    ]
  },
  "ementas": {
    "fonte": "",
    "aviso": "Consulte o texto oficial no site."
  }
};
