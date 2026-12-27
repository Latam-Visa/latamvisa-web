// La Previa: ensayar en inglés el momento real que viene.
// La primera frase de cada escena está escrita aquí: arrancar no gasta IA.

export interface Escena {
  id: string
  titulo: string
  gancho: string
  personaje: string
  contexto: string // para el modelo, en inglés
  apertura: string
  aperturaEs: string
}

export const ESCENAS: Escena[] = [
  {
    id: 'entrevista',
    titulo: 'La entrevista del camello que sí quieres',
    gancho: 'De tu profesión, no del trabajo que te tocó aceptar.',
    personaje: 'Karen, hiring manager',
    contexto: 'A job interview in Australia for a role in the learner\'s own profession. You are Karen, a friendly but busy hiring manager. Find out what their profession is, then ask about experience, a real example, and why them.',
    apertura: "Hi, I'm Karen. Thanks for coming in today! So, tell me a little bit about yourself.",
    aperturaEs: 'Hola, soy Karen. ¡Gracias por venir hoy! Cuéntame un poco sobre ti.',
  },
  {
    id: 'jefe',
    titulo: 'Pedirle al jefe lo que es justo',
    gancho: 'Más horas, un aumento o que te paguen lo que falta.',
    personaje: 'Dave, tu jefe',
    contexto: 'The learner needs to raise something with their boss: more hours, a raise, or missing pay. You are Dave, a decent, laid-back Australian boss who is distracted and needs them to be clear and specific.',
    apertura: "Hey mate, how's it going? You wanted to have a chat?",
    aperturaEs: 'Hola, ¿cómo vas? ¿Querías hablar conmigo?',
  },
  {
    id: 'arriendo',
    titulo: 'Conseguir el cuarto',
    gancho: 'Que te escojan a ti en la visita.',
    personaje: 'Sophie, dueña de casa',
    contexto: 'A room inspection in a share house in Australia. You are Sophie, who is choosing a new housemate. Ask about work, habits and move-in date. Mention weekly rent and bond so the learner has to ask questions.',
    apertura: "Hi there, come on in! I'm Sophie. So, are you looking for a room for yourself?",
    aperturaEs: 'Hola, ¡sigue! Soy Sophie. ¿Buscas un cuarto para ti?',
  },
  {
    id: 'medico',
    titulo: 'Explicarle al médico qué te duele',
    gancho: 'Lejos de mamá, toca saber decirlo.',
    personaje: 'Dr Patel',
    contexto: 'A GP appointment in Australia. You are Dr Patel, calm and kind. Ask where it hurts, since when, and about medication. This is language practice only: never give a diagnosis or medical advice, even inside the scene.',
    apertura: "Good morning, I'm Dr Patel. Have a seat. What brings you in today?",
    aperturaEs: 'Buenos días, soy el doctor Patel. Siéntate. ¿Qué te trae por aquí?',
  },
  {
    id: 'aeropuerto',
    titulo: 'La llegada al aeropuerto',
    gancho: 'Las primeras preguntas en inglés de tu nueva vida.',
    personaje: 'Oficial del aeropuerto',
    contexto: 'Arrival at an Australian airport. You are a polite, professional border officer. Ask ordinary questions: purpose of the trip, length of stay, accommodation, food in the luggage. The learner should answer truthfully. This is language practice only: never give visa or immigration advice.',
    apertura: 'Good evening. Passport, please. What brings you to Australia?',
    aperturaEs: 'Buenas noches. Pasaporte, por favor. ¿Qué te trae a Australia?',
  },
  {
    id: 'amigos',
    titulo: 'El asado con australianos',
    gancho: 'Dejar de sonreír y asentir. Ahora sí, hablar.',
    personaje: 'Josh, un amigo nuevo',
    contexto: 'A backyard barbecue in Australia. You are Josh, warm and curious, who just met the learner. Make small talk, use a few common Aussie expressions, and be genuinely curious about their country.',
    apertura: "G'day! I don't think we've met, I'm Josh. So where are you from?",
    aperturaEs: '¡Buenas! Creo que no nos conocemos, soy Josh. ¿De dónde eres?',
  },
]

export const NIVELES = {
  arrancando: { nombre: 'Arrancando', guia: 'Beginner (A1-A2). Use very short, simple sentences and common words. One question at a time.' },
  defiendo: { nombre: 'Me defiendo', guia: 'Intermediate (B1). Speak naturally but clearly, with an everyday expression now and then.' },
  duro: { nombre: 'Dale duro', guia: 'Upper intermediate or more (B2+). Speak like a real Australian: idioms, follow-up questions, a little pressure.' },
} as const

export type Nivel = keyof typeof NIVELES
export const MAX_TURNOS = 10
