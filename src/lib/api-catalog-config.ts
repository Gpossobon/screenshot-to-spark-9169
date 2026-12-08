import type { Catalog } from "./api-endpoints";
export type DataField = {
  key: string;
  label: string;
  type?: "text" | "number" | "checkbox" | "textarea" | "datetime-local" | "url" | "json" | "select";
  options?: { value: string; label: string }[];
  required?: boolean;
  help?: string;
};
export const catalogLabels: Record<Catalog, string> = {
  alunos: "Alunos",
  equipes: "Equipes",
  turmas: "Turmas",
  professores: "Professores",
  eventos: "Evento e horários",
  noticias: "Notícias",
  largadas: "Resultados por rodada",
  inscricoes: "Inscrições",
};
export const recordFields: Partial<Record<Catalog, DataField[]>> = {
  alunos: [
    { key: "idGoogle", label: "UID da conta Firebase", required: true },
    { key: "nome", label: "Nome completo", required: true },
    { key: "ra", label: "RA", required: true },
    { key: "campus", label: "Campus", required: true },
    { key: "turma", label: "Turma", required: true },
  ],
  equipes: [
    { key: "nome", label: "Nome da equipe", required: true },
    { key: "ies", label: "Instituição", required: true },
    { key: "logotipoUrl", label: "Endereço do logotipo", type: "url" },
    { key: "competidora", label: "Equipe competidora", type: "checkbox" },
  ],
  eventos: [
    { key: "nome", label: "Nome do evento", required: true },
    { key: "edicao", label: "Edição" },
    { key: "data", label: "Data e hora", type: "datetime-local" },
    { key: "dataFim", label: "Data e hora de encerramento", type: "datetime-local" },
    { key: "local", label: "Local" },
    { key: "rodadaAtual", label: "Rodada atual", type: "number" },
    {
      key: "programacao",
      label: "Programação e horários (JSON)",
      type: "json",
      help: 'Use uma lista de itens, por exemplo: [{"horario":"09:00","titulo":"Credenciamento","descricao":"Recepção das equipes","etapa":"Classificatória"}].',
    },
  ],
  professores: [
    { key: "nome", label: "Nome completo", required: true },
    { key: "email", label: "E-mail" },
  ],
  turmas: [
    { key: "uc", label: "Unidade curricular", required: true },
    { key: "professor1", label: "Professor 1" },
    { key: "professor2", label: "Professor 2" },
  ],
  noticias: [
    { key: "titulo", label: "Título", required: true },
    { key: "texto", label: "Texto", type: "textarea", required: true },
    { key: "categoria", label: "Categoria", required: true },
    { key: "imagemUrl", label: "Endereço da imagem", type: "url" },
    { key: "dataPublicacao", label: "Data de publicação", type: "datetime-local" },
    { key: "validoAte", label: "Válida até", type: "datetime-local" },
  ],
  largadas: [
    { key: "equipe", label: "Equipe", required: true },
    { key: "rodada", label: "Rodada", type: "number", required: true },
    { key: "distancia", label: "Distância oficial (m)", type: "number" },
    { key: "dns", label: "Não largou (DNS)", type: "checkbox" },
    { key: "noShow", label: "Não compareceu", type: "checkbox" },
  ],
  inscricoes: [
    { key: "event_id", label: "Identificador do evento", required: true },
    { key: "team_id", label: "Identificador da equipe", required: true },
  ],
};
export const fieldLabels: Record<string, string> = {
  id: "Identificador",
  idGoogle: "Identificador da conta",
  nome: "Nome",
  email: "E-mail",
  ra: "RA",
  campus: "Campus",
  turma: "Turma",
  uc: "Unidade curricular",
  capitao: "Capitão",
  integrantes: "Integrantes",
  ies: "Instituição",
  competidora: "Competidora",
  logotipoUrl: "Logotipo",
  edicao: "Edição",
  local: "Local",
  data: "Data",
  rodadaAtual: "Rodada atual",
  equipes: "Equipes",
  equipe: "Equipe",
  rodada: "Rodada",
  distancia: "Distância (m)",
  dns: "Não largou",
  noShow: "Não compareceu",
  titulo: "Título",
  texto: "Texto",
  categoria: "Categoria",
  imagemUrl: "Imagem",
  dataPublicacao: "Publicação",
  validoAte: "Válida até",
  programacao: "Programação e horários",
  dataFim: "Encerramento",
  professor1: "Professor 1",
  professor2: "Professor 2",
  event_id: "Evento",
  team_id: "Equipe",
  user_id: "Aluno",
};
export const canEditCatalog = (c: Catalog) => c === "alunos" || c === "equipes";
export const canCreateCatalog = (c: Catalog) =>
  c === "alunos" || c === "noticias" || c === "largadas" || c === "inscricoes";
