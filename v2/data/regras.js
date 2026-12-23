// Regras do Planejador do Mestrado PPGES.
// Edite o objeto abaixo (é JSON válido) ou use a tela "Regras" do app e baixe um novo arquivo.
// Este formato funciona tanto no GitHub Pages quanto abrindo o index.html direto do computador.
window.REGRAS_PPGES = {
  "formato": "planejador-ppges-regras",
  "versao": "2026-12-23",
  "descricao": "Regimento PPGES v4.0, IN II (14/03/2026), IN III (12/2026, com o Anexo I), IN IV, IN VI e IN IX",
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
      "id": "AL5175",
      "codigo": "AL5175",
      "idsAntigos": [
        "ES-ADVERSARIAL"
      ],
      "nome": "Engenharia de Software Adversarial",
      "creditos": 4,
      "grupo": "II",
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
    "codigo": "AL5148",
    "min": 1,
    "max": 4,
    "fonte": "Regimento, Art. 19, II; IN II, Seção I, 1, iv",
    "permiteDispensa": true,
    "fonteDispensa": "IN VI, Art. 5º (experiência didática prévia no ensino superior)"
  },
  "seminario": {
    "nome": "Seminário de Andamento",
    "codigo": "AL5178",
    "min": 1,
    "max": 4,
    "maxEdicoes": 4,
    "horasPorCredito": 15,
    "fonte": "Regimento, Art. 19, VIII; IN II, Seção I, 1, v; IN IX, itens 4 a 6"
  },
  "producao": {
    "formato": "in3-anexo1",
    "versaoNorma": "IN III atualizada, arquivo in-iii_12_2026.pdf (recebido em 2026-12-22)",
    "tetoGlobal": 12,
    "fonteTetoGlobal": "IN III, Art. 4º; Anexo I, Art. 7º",
    "estagioContaNoTeto": false,
    "fonteEstagioContaNoTeto": "Anexo I, Art. 20; decisão do Adriano em 2026-12-23: o estágio fica fora do teto de 12 (A1)",
    "janelaAnteriorIngresso": {
      "semestres": 2,
      "fonte": "IN III, Art. 2º, § 2º",
      "ambiguidade": "A3"
    },
    "arredondar": false,
    "fonteArredondar": "Anexo I, Art. 8º, § 3º (sem arredondamento)",
    "capitulos": [
      {
        "id": "pesquisa",
        "nome": "Pesquisa publicada",
        "fonte": "Anexo I, Parte II, Cap. I",
        "teto": null,
        "categorias": [
          {
            "id": "artigo",
            "nome": "Artigo científico",
            "fonte": "Anexo I, Art. 8º",
            "calculo": "classe",
            "acumulo": "soma",
            "teto": null,
            "autoria": "orientador",
            "permiteAnteriorIngresso": true,
            "distribuiCoautores": true,
            "aceitaPendente": true,
            "secoes": [
              {
                "id": "regional",
                "nome": "Regional",
                "teto": 4,
                "fonte": "Art. 8º, § 1º"
              },
              {
                "id": "nacional",
                "nome": "Nacional",
                "teto": 8,
                "fonte": "Art. 8º, § 1º"
              },
              {
                "id": "internacional",
                "nome": "Internacional",
                "teto": 12,
                "fonte": "Art. 8º, § 1º"
              }
            ],
            "classes": [
              {
                "id": "regional",
                "nome": "Regional",
                "secao": "regional",
                "creditos": 2,
                "fonte": "Art. 8º, I"
              },
              {
                "id": "nacional-workshop",
                "nome": "Nacional: workshops, eventos satélites e outras trilhas",
                "secao": "nacional",
                "creditos": 3,
                "fonte": "Art. 8º, II"
              },
              {
                "id": "nacional-principal",
                "nome": "Nacional: periódico ou trilha principal de simpósio",
                "secao": "nacional",
                "creditos": 4,
                "fonte": "Art. 8º, III",
                "ambiguidade": "A6"
              },
              {
                "id": "internacional",
                "nome": "Internacional: conferência ou periódico",
                "secao": "internacional",
                "porQualis": {
                  "A1": 12,
                  "A2": 10,
                  "A3": 8,
                  "A4": 6
                },
                "outros": 4,
                "fonte": "Art. 8º, IV",
                "ambiguidade": "A5"
              }
            ],
            "fatores": [
              {
                "id": "curto",
                "nome": "Artigo curto, resumo ou pôster",
                "fator": 0.5,
                "fonte": "Art. 8º, § 3º"
              },
              {
                "id": "premiado",
                "nome": "Premiação oficial do trabalho",
                "fator": 1.5,
                "fonte": "Art. 8º, § 3º"
              }
            ]
          },
          {
            "id": "livro",
            "nome": "Livros e capítulos",
            "fonte": "Anexo I, Art. 9º",
            "calculo": "classe",
            "acumulo": "soma",
            "teto": 8,
            "autoria": "orientador",
            "permiteAnteriorIngresso": true,
            "distribuiCoautores": true,
            "aceitaPendente": true,
            "classes": [
              {
                "id": "livro-nacional",
                "nome": "Livro com corpo editorial nacional",
                "creditos": 4,
                "fonte": "Art. 9º, I"
              },
              {
                "id": "livro-internacional",
                "nome": "Livro com corpo editorial internacional",
                "creditos": 8,
                "fonte": "Art. 9º, II"
              },
              {
                "id": "capitulo",
                "nome": "Capítulo revisado por pares",
                "creditos": 4,
                "fonte": "Art. 9º, III"
              }
            ],
            "observacao": "Livro inteiro e capítulo do mesmo livro: só a maior pontuação (Art. 9º, § 2º). Use mesmoItemDe."
          },
          {
            "id": "outras-pesquisa",
            "nome": "Outras produções de pesquisa",
            "fonte": "Anexo I, Art. 10",
            "calculo": "conselho",
            "acumulo": "soma",
            "teto": null,
            "autoria": "orientador",
            "distribuiCoautores": false,
            "observacao": "Pontuação e teto definidos pelo Conselho no pedido. O valor informado é só uma estimativa.",
            "ambiguidade": "A12"
          }
        ]
      },
      {
        "id": "artefatos",
        "nome": "Artefatos técnicos",
        "fonte": "Anexo I, Parte II, Cap. II",
        "teto": null,
        "categorias": [
          {
            "id": "software",
            "nome": "Software / aplicativo / componente",
            "fonte": "Anexo I, Art. 11",
            "calculo": "baseBonus",
            "acumulo": "maior",
            "teto": null,
            "tetoBase": 2,
            "tetoBonus": 4,
            "autoria": "orientador-computacao",
            "distribuiCoautores": true,
            "base": [
              {
                "id": "registro",
                "nome": "Registro de software (INPI ou equivalente)",
                "creditos": 2,
                "fonte": "Art. 11, I"
              },
              {
                "id": "loja",
                "nome": "Publicação em loja oficial de aplicativos",
                "creditos": 2,
                "fonte": "Art. 11, II"
              },
              {
                "id": "biblioteca",
                "nome": "Biblioteca / API / SDK / plugin / módulo em catálogo oficial",
                "creditos": 2,
                "fonte": "Art. 11, III"
              }
            ],
            "bonus": [
              {
                "id": "adocao",
                "nome": "Adoção por organização externa (ao menos uma)",
                "creditos": 2,
                "fonte": "Art. 11, IV"
              },
              {
                "id": "transferencia",
                "nome": "Transferência / licenciamento / cessão para organização externa",
                "creditos": 2,
                "fonte": "Art. 11, V"
              },
              {
                "id": "alcance",
                "nome": "Mais de 500 usuários únicos ativos ou ao menos 50 estrelas no GitHub",
                "creditos": 2,
                "fonte": "Art. 11, VI e § 3º"
              },
              {
                "id": "prototipo-validado",
                "nome": "Protótipo com validação externa",
                "creditos": 1,
                "fonte": "Art. 11, VII"
              },
              {
                "id": "impacto",
                "nome": "Impacto social comprovado",
                "creditos": 2,
                "fonte": "Art. 11, VIII"
              },
              {
                "id": "premiacao",
                "nome": "Premiação oficial pelo software",
                "creditos": 2,
                "fonte": "Art. 11, IX"
              }
            ]
          },
          {
            "id": "base-dados",
            "nome": "Base de dados",
            "fonte": "Anexo I, Art. 12",
            "calculo": "baseBonus",
            "acumulo": "maior",
            "teto": null,
            "tetoBase": 1,
            "tetoBonus": 5,
            "autoria": "orientador-computacao",
            "distribuiCoautores": true,
            "base": [
              {
                "id": "doi",
                "nome": "Publicação aberta com DOI, licença e documentação",
                "creditos": 1,
                "fonte": "Art. 12, I"
              }
            ],
            "bonus": [
              {
                "id": "uso-externo",
                "nome": "Uso por terceiro externo (pessoa jurídica)",
                "creditos": 1,
                "fonte": "Art. 12, II e § 2º"
              },
              {
                "id": "alcance",
                "nome": "Mais de 1.000 downloads ou mais de 1.000 usuários únicos",
                "creditos": 2,
                "fonte": "Art. 12, III e § 2º"
              },
              {
                "id": "impacto",
                "nome": "Impacto social comprovado",
                "creditos": 2,
                "fonte": "Art. 12, IV"
              },
              {
                "id": "premiacao",
                "nome": "Premiação oficial pela base",
                "creditos": 2,
                "fonte": "Art. 12, V"
              },
              {
                "id": "transferencia",
                "nome": "Transferência formal ou licenciamento executado",
                "creditos": 2,
                "fonte": "Art. 12, VI"
              }
            ]
          },
          {
            "id": "protocolo",
            "nome": "Protocolos e normas",
            "fonte": "Anexo I, Art. 13",
            "calculo": "baseBonus",
            "acumulo": "maior",
            "teto": null,
            "tetoBase": 2,
            "tetoBonus": 4,
            "autoria": "orientador-computacao",
            "distribuiCoautores": true,
            "base": [
              {
                "id": "protocolo",
                "nome": "Protocolo, benchmark, norma, política ou procedimento aberto, reproduzível e validado independentemente",
                "creditos": 2,
                "fonte": "Art. 13, I"
              }
            ],
            "bonus": [
              {
                "id": "adocao",
                "nome": "Adoção formal por organização externa",
                "creditos": 2,
                "fonte": "Art. 13, II"
              },
              {
                "id": "impacto",
                "nome": "Impacto social comprovado",
                "creditos": 2,
                "fonte": "Art. 13, III"
              },
              {
                "id": "transferencia",
                "nome": "Transferência formal ou licenciamento executado",
                "creditos": 2,
                "fonte": "Art. 13, IV"
              }
            ],
            "mesmoAto": [
              [
                "adocao",
                "transferencia"
              ]
            ],
            "fonteMesmoAto": "Art. 13, § 3º",
            "observacao": "Benchmark e dados num único artefato: maior entre esta categoria e Base de dados (Art. 13, § 2º). Use mesmoItemDe."
          },
          {
            "id": "patente",
            "nome": "Patente",
            "fonte": "Anexo I, Art. 14",
            "calculo": "classe",
            "acumulo": "soma",
            "teto": 12,
            "autoria": "orientador-computacao",
            "distribuiCoautores": true,
            "classes": [
              {
                "id": "patente",
                "nome": "Patente depositada ou concedida (discente como inventor)",
                "creditos": 12,
                "fonte": "Art. 14, I"
              }
            ],
            "observacao": "Depósito e concessão são o mesmo pedido (Art. 14, parágrafo único). Use mesmoItemDe."
          },
          {
            "id": "documento-tecnico",
            "nome": "Documento técnico autônomo",
            "fonte": "Anexo I, Art. 15",
            "calculo": "classe",
            "acumulo": "soma",
            "teto": 2,
            "autoria": "orientador-computacao",
            "distribuiCoautores": true,
            "ambiguidade": "A13",
            "classes": [
              {
                "id": "relatorio",
                "nome": "Relatório técnico / estudo aplicado",
                "creditos": 1,
                "fonte": "Art. 15, I"
              },
              {
                "id": "manual",
                "nome": "Manual / guia / playbook / arquitetura de referência",
                "creditos": 1,
                "fonte": "Art. 15, II"
              }
            ]
          },
          {
            "id": "produto-tecnologico",
            "nome": "Produto tecnológico (sem classe específica)",
            "fonte": "Anexo I, Art. 16",
            "calculo": "baseBonus",
            "acumulo": "maior",
            "teto": null,
            "tetoBase": 4,
            "tetoBonus": null,
            "tetoPorItem": 8,
            "autoria": "orientador-computacao",
            "distribuiCoautores": true,
            "base": [
              {
                "id": "lancamento",
                "nome": "Lançamento externo com aceite formal",
                "creditos": 2,
                "fonte": "Art. 16, I"
              },
              {
                "id": "venda",
                "nome": "Primeira venda ou contratação paga",
                "creditos": 4,
                "fonte": "Art. 16, II"
              },
              {
                "id": "adocao",
                "nome": "Adoção externa / tecnologia social ou educacional",
                "creditos": 2,
                "fonte": "Art. 16, III"
              }
            ],
            "baseOuBonus": [
              {
                "id": "transferencia",
                "nome": "Transferência / licenciamento / cessão",
                "creditos": 2,
                "fonte": "Art. 16, V e § 2º"
              }
            ],
            "bonus": [
              {
                "id": "escala",
                "nome": "Escala: 3 organizações ou 3 clientes externos distintos",
                "creditos": 2,
                "fonte": "Art. 16, IV"
              },
              {
                "id": "ganho",
                "nome": "Ganho mensurável no uso externo",
                "creditos": 2,
                "fonte": "Art. 16, VI"
              }
            ]
          },
          {
            "id": "startup",
            "nome": "Startup / spin-off",
            "fonte": "Anexo I, Art. 17",
            "calculo": "cumulativo",
            "acumulo": "maior",
            "teto": null,
            "tetoPorItem": 12,
            "autoria": "orientador-computacao",
            "distribuiCoautores": false,
            "ambiguidade": "A11",
            "classes": [
              {
                "id": "formalizacao",
                "nome": "Formalização com tração comprovada",
                "creditos": 4,
                "requer": "tracao",
                "fonte": "Art. 17, I e parágrafo único"
              },
              {
                "id": "pre-incubacao",
                "nome": "Pré-incubação em parque tecnológico",
                "creditos": 4,
                "fonte": "Art. 17, II"
              },
              {
                "id": "vesting",
                "nome": "Contrato de vesting",
                "creditos": 4,
                "fonte": "Art. 17, III"
              }
            ],
            "bonus": [
              {
                "id": "fomento",
                "nome": "Fomento ou investimento externo recebido",
                "creditos": 2,
                "fonte": "Art. 17, IV"
              }
            ]
          }
        ]
      },
      {
        "id": "extensao",
        "nome": "Ações de extensão",
        "fonte": "Anexo I, Parte II, Cap. III",
        "teto": null,
        "categorias": [
          {
            "id": "extensao",
            "nome": "Participação em ação de extensão",
            "fonte": "Anexo I, Art. 18",
            "calculo": "horas",
            "acumulo": "curso",
            "teto": 4,
            "horasPorCredito": 15,
            "tetoHoras": 4,
            "autoria": "nenhuma",
            "distribuiCoautores": false,
            "bonus": [
              {
                "id": "impacto",
                "nome": "Impacto social comprovado",
                "creditos": 2,
                "fonte": "Art. 18, II"
              },
              {
                "id": "adocao",
                "nome": "Adoção por três organizações ou comunidades externas distintas",
                "creditos": 2,
                "fonte": "Art. 18, III"
              }
            ],
            "observacao": "Horas de ações distintas somam; cada bloco completo de 15 h vale 1. Cada bônus uma vez no curso e só com pelo menos 1 crédito por horas."
          }
        ]
      },
      {
        "id": "wpies",
        "nome": "WPIES",
        "fonte": "Anexo I, Parte II, Cap. IV",
        "teto": null,
        "categorias": [
          {
            "id": "wpies",
            "nome": "Participação no WPIES",
            "fonte": "Anexo I, Art. 19",
            "calculo": "edicao",
            "acumulo": "curso",
            "teto": 5,
            "autoria": "nenhuma",
            "distribuiCoautores": false,
            "ambiguidade": "A9",
            "criterios": [
              {
                "id": "participacao",
                "nome": "Participação comprovada",
                "creditos": 1,
                "base": true,
                "fonte": "Art. 19, I"
              },
              {
                "id": "trabalho",
                "nome": "Apresentação de trabalho",
                "creditos": 2,
                "fonte": "Art. 19, II"
              },
              {
                "id": "poster",
                "nome": "Apresentação de pôster",
                "creditos": 2,
                "fonte": "Art. 19, III"
              },
              {
                "id": "trabalho-artigo",
                "nome": "Apresentação de trabalho com artigo aceito",
                "creditos": 3,
                "substitui": "trabalho",
                "fonte": "Art. 19, IV"
              },
              {
                "id": "palestra",
                "nome": "Palestra como convidado (mínimo 40 min)",
                "creditos": 2,
                "fonte": "Art. 19, V e § 3º"
              }
            ]
          }
        ]
      },
      {
        "id": "ensino",
        "nome": "Estágio em docência",
        "fonte": "Anexo I, Parte II, Cap. V",
        "teto": null,
        "categorias": [
          {
            "id": "ensino",
            "nome": "Estágio em Docência",
            "fonte": "Anexo I, Art. 20",
            "calculo": "externo",
            "componente": "estagio",
            "teto": 4,
            "horasPorCredito": 15,
            "observacao": "Lançado no componente de estágio que já existe. Não é um tipo de produção, para não contar duas vezes, e não consome o teto de 12.",
            "ambiguidade": "A1"
          }
        ]
      },
      {
        "id": "ppges",
        "nome": "Atividades vinculadas ao PPGES",
        "fonte": "Anexo I, Parte II, Cap. VI",
        "teto": 4,
        "fonteTeto": "Art. 21",
        "tetosCompartilhados": [
          {
            "id": "projeto-experiencia",
            "categorias": [
              "projeto",
              "experiencia"
            ],
            "teto": 2,
            "fonte": "Art. 22 e Art. 23"
          }
        ],
        "categorias": [
          {
            "id": "projeto",
            "nome": "Projeto ou cooperação institucional",
            "fonte": "Anexo I, Art. 22",
            "calculo": "classe",
            "acumulo": "soma",
            "teto": 2,
            "autoria": "nenhuma",
            "distribuiCoautores": false,
            "classes": [
              {
                "id": "cooperacao-nacional",
                "nome": "Cooperação interinstitucional nacional",
                "creditos": 1,
                "fonte": "Art. 22, I"
              },
              {
                "id": "pdi",
                "nome": "P&D&I com financiamento externo ou parceria com empresa ou órgão público",
                "creditos": 2,
                "fonte": "Art. 22, II"
              }
            ]
          },
          {
            "id": "experiencia",
            "nome": "Experiência técnica ou mobilidade",
            "fonte": "Anexo I, Art. 23",
            "calculo": "classe",
            "acumulo": "maior",
            "teto": 2,
            "autoria": "nenhuma",
            "distribuiCoautores": false,
            "classes": [
              {
                "id": "mobilidade-nacional",
                "nome": "Mobilidade acadêmica nacional",
                "creditos": 1,
                "fonte": "Art. 23, I"
              },
              {
                "id": "mobilidade-internacional",
                "nome": "Mobilidade acadêmica internacional",
                "creditos": 2,
                "fonte": "Art. 23, II"
              },
              {
                "id": "estagio-tecnico",
                "nome": "Estágio técnico / residência / imersão",
                "creditos": 2,
                "fonte": "Art. 23, III"
              }
            ]
          },
          {
            "id": "gestao",
            "nome": "Gestão acadêmica do PPGES",
            "fonte": "Anexo I, Art. 24",
            "calculo": "classe",
            "acumulo": "maior",
            "teto": 1,
            "autoria": "nenhuma",
            "distribuiCoautores": false,
            "classes": [
              {
                "id": "autoavaliacao",
                "nome": "Comissão de Autoavaliação",
                "creditos": 1,
                "fonte": "Art. 24, I"
              },
              {
                "id": "bolsa",
                "nome": "Comissão de Bolsa",
                "creditos": 1,
                "fonte": "Art. 24, II"
              },
              {
                "id": "planejamento",
                "nome": "Comissão de Planejamento Estratégico",
                "creditos": 1,
                "fonte": "Art. 24, III"
              }
            ]
          },
          {
            "id": "organizacao-evento",
            "nome": "Organização de evento técnico-científico",
            "fonte": "Anexo I, Art. 25",
            "calculo": "classe",
            "acumulo": "soma",
            "teto": 1,
            "autoria": "nenhuma",
            "distribuiCoautores": false,
            "classes": [
              {
                "id": "organizacao",
                "nome": "Organização de evento técnico-científico do PPGES",
                "creditos": 1,
                "fonte": "Art. 25, I"
              }
            ]
          },
          {
            "id": "representacao",
            "nome": "Representação ou ação de equidade",
            "fonte": "Anexo I, Art. 26",
            "calculo": "classe",
            "acumulo": "soma",
            "teto": 1,
            "autoria": "nenhuma",
            "distribuiCoautores": false,
            "classes": [
              {
                "id": "representacao-discente",
                "nome": "Representação discente",
                "creditos": 1,
                "fonte": "Art. 26, I"
              },
              {
                "id": "equidade",
                "nome": "Ação de inclusão, acessibilidade ou equidade",
                "creditos": 1,
                "fonte": "Art. 26, II"
              }
            ]
          },
          {
            "id": "infraestrutura",
            "nome": "Infraestrutura de pesquisa",
            "fonte": "Anexo I, Art. 27",
            "calculo": "classe",
            "acumulo": "soma",
            "teto": 2,
            "autoria": "nenhuma",
            "distribuiCoautores": false,
            "ambiguidade": "A14",
            "classes": [
              {
                "id": "recurso-compartilhado",
                "nome": "Recurso de pesquisa compartilhado",
                "creditos": 2,
                "fonte": "Art. 27, I"
              }
            ]
          },
          {
            "id": "mentoria",
            "nome": "Mentoria acadêmica",
            "fonte": "Anexo I, Art. 28",
            "calculo": "classe",
            "acumulo": "soma",
            "teto": 1,
            "autoria": "nenhuma",
            "distribuiCoautores": false,
            "classes": [
              {
                "id": "mentoria",
                "nome": "Mentoria de graduação / iniciação científica",
                "creditos": 1,
                "fonte": "Art. 28, I"
              }
            ]
          }
        ]
      }
    ],
    "observacao": "Créditos pela IN III (12/2026), Anexo I: capítulos, categorias, classes, bônus e tetos em cada nível. O Conselho do PPGES confere as evidências e atribui os créditos."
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
