// Preguntas para 3º de primaria (Aragón). La primera opción de cada pregunta es la correcta;
// el juego las desordena al mostrarlas.
const ASIGNATURAS = {
  mates:    { nombre: "Mates",            icono: "🔢", color: "#3b82f6", voz: "es-ES" },
  lengua:   { nombre: "Lengua",           icono: "📖", color: "#ef4444", voz: "es-ES" },
  cuerpo:   { nombre: "Cuerpo humano",    icono: "🫀", color: "#ec4899", voz: "es-ES" },
  musica:   { nombre: "Música",           icono: "🎵", color: "#a855f7", voz: "es-ES" },
  naturales:{ nombre: "Ciencias naturales", icono: "🌱", color: "#22c55e", voz: "es-ES" },
  sociales: { nombre: "Ciencias sociales",  icono: "🗺️", color: "#f59e0b", voz: "es-ES" },
  catalan:  { nombre: "Català",           icono: "🐉", color: "#eab308", voz: "ca-ES" },
  ingles:   { nombre: "English",          icono: "🇬🇧", color: "#0ea5e9", voz: "en-GB" },
};

const PREGUNTAS = {
  lengua: [
    ["¿Qué palabra es un sinónimo de «contento»?", "Alegre", "Triste", "Cansado", "Enfadado"],
    ["¿Qué palabra es lo contrario (antónimo) de «alto»?", "Bajo", "Grande", "Largo", "Gordo"],
    ["¿Qué palabra es lo contrario de «abrir»?", "Cerrar", "Entrar", "Subir", "Correr"],
    ["En «El perro corre mucho», ¿cuál es el verbo?", "Corre", "Perro", "Mucho", "El"],
    ["En «La casa blanca», ¿cuál es el adjetivo?", "Blanca", "Casa", "La", "Ninguna"],
    ["¿Cuál de estas palabras es un nombre (sustantivo)?", "Mesa", "Saltar", "Bonito", "Rápido"],
    ["¿Cuál es el plural de «lápiz»?", "Lápices", "Lápizes", "Lápizs", "Lápiz"],
    ["¿Cuál es el plural de «pez»?", "Peces", "Pezes", "Pezs", "Peses"],
    ["¿Cómo se escribe bien?", "Hormiga", "Ormiga", "Hormija", "Ormija"],
    ["¿Cómo se escribe bien?", "Bicicleta", "Vicicleta", "Bizicleta", "Bicicleda"],
    ["¿Cómo se escribe bien?", "Jirafa", "Girafa", "Jirrafa", "Gyrafa"],
    ["¿Cómo se escribe bien?", "Llave", "Yave", "Llabe", "Yabe"],
    ["¿Cuántas sílabas tiene «mariposa»?", "4", "3", "5", "2"],
    ["¿Cuántas sílabas tiene «sol»?", "1", "2", "3", "0"],
    ["¿Cuántas sílabas tiene «elefante»?", "4", "3", "5", "6"],
    ["¿Qué palabra va con mayúscula?", "Zaragoza", "mesa", "perro", "árbol"],
    ["¿Cuál es el femenino de «león»?", "Leona", "Leóna", "Leoncita", "Leonesa"],
    ["¿Cuál es el femenino de «caballo»?", "Yegua", "Caballa", "Vaca", "Cabra"],
    ["¿Qué letra va al final de una pregunta?", "?", "!", ".", ","],
    ["Ordena alfabéticamente: ¿cuál va primero?", "Árbol", "Casa", "Barco", "Dedo"],
    ["¿Qué palabra es aguda (fuerza al final)?", "Camión", "Mesa", "Árbol", "Lápiz"],
    ["«Panadero» viene de la palabra…", "Pan", "Pana", "Dero", "Nada"],
    ["¿Cuál es una palabra compuesta?", "Sacapuntas", "Pelota", "Ventana", "Cuaderno"],
    ["«Perro, gato y pez» son…", "Nombres de animales", "Verbos", "Adjetivos", "Colores"],
    ["¿Qué palabra es un verbo?", "Cantar", "Canción", "Cantante", "Bonita"],
    ["¿Cómo se escribe bien?", "Guitarra", "Gitarra", "Gütarra", "Jitarra"],
    ["¿Cómo se escribe bien?", "Pingüino", "Pinguino", "Pinjüino", "Pingüíno"],
    ["Antes de «p» y «b» se escribe…", "m", "n", "ñ", "r"],
  ],
  cuerpo: [
    ["¿Qué órgano bombea la sangre?", "El corazón", "El estómago", "Los pulmones", "El cerebro"],
    ["¿Con qué respiramos?", "Con los pulmones", "Con el corazón", "Con el hígado", "Con los riñones"],
    ["¿Qué órgano manda en todo el cuerpo?", "El cerebro", "El corazón", "El estómago", "La lengua"],
    ["¿Cuántos sentidos tenemos?", "5", "3", "4", "7"],
    ["¿Con qué sentido notamos si algo está caliente?", "El tacto", "La vista", "El oído", "El olfato"],
    ["¿Con qué órgano olemos?", "La nariz", "La lengua", "Los ojos", "Las orejas"],
    ["¿Dónde se hace la digestión de la comida?", "En el estómago", "En los pulmones", "En el corazón", "En el cerebro"],
    ["¿Qué hueso protege el cerebro?", "El cráneo", "La rodilla", "La costilla", "El fémur"],
    ["Las costillas protegen…", "El corazón y los pulmones", "Los pies", "Las manos", "Los dientes"],
    ["¿Cuál es el hueso más largo del cuerpo?", "El fémur", "El cráneo", "La costilla", "El dedo"],
    ["Los músculos sirven para…", "Movernos", "Respirar aire", "Ver", "Oír"],
    ["Los dientes de leche se cambian por…", "Dientes definitivos", "Muelas de leche", "Huesos", "Nada"],
    ["¿Qué debemos hacer después de comer?", "Lavarnos los dientes", "Correr mucho", "Dormir siempre", "Comer chuches"],
    ["La sangre va por unos tubos llamados…", "Venas y arterias", "Huesos", "Músculos", "Nervios"],
    ["¿Qué aire tomamos al respirar?", "Oxígeno", "Humo", "Agua", "Arena"],
    ["Para crecer sanos debemos…", "Comer variado y dormir bien", "Comer solo dulces", "No movernos", "Dormir poco"],
    ["Las articulaciones, como la rodilla, sirven para…", "Doblar el cuerpo", "Pensar", "Oler", "Comer"],
    ["¿Qué órgano está cubierto por la piel?", "Todo el cuerpo", "Solo la cara", "Solo las manos", "Ninguno"],
    ["¿Con qué parte vemos?", "Los ojos", "La nariz", "La boca", "La piel"],
    ["¿Qué sentido usamos para saborear?", "El gusto", "El oído", "La vista", "El tacto"],
    ["La columna vertebral está en…", "La espalda", "La cabeza", "La barriga", "Los pies"],
    ["¿Cuántos dientes definitivos tiene un adulto (más o menos)?", "32", "10", "100", "20"],
    ["Los alimentos con mucha fruta y verdura nos dan…", "Vitaminas", "Caries", "Fiebre", "Sueño"],
    ["La saliva está en…", "La boca", "Los ojos", "Las manos", "Los pies"],
  ],
  musica: [
    ["¿Cuántas notas musicales hay?", "7", "5", "8", "10"],
    ["¿Qué nota va después de «do»?", "Re", "Mi", "Si", "Sol"],
    ["¿Qué nota va después de «sol»?", "La", "Fa", "Si", "Do"],
    ["¿Dónde se escriben las notas?", "En el pentagrama", "En el tambor", "En la flauta", "En el piano"],
    ["¿Cuántas líneas tiene el pentagrama?", "5", "4", "6", "7"],
    ["¿Qué instrumento es de cuerda?", "La guitarra", "La flauta", "El tambor", "La trompeta"],
    ["¿Qué instrumento es de viento?", "La flauta", "El violín", "El tambor", "La guitarra"],
    ["¿Qué instrumento es de percusión?", "El tambor", "La flauta", "El violín", "El arpa"],
    ["¿Cuántos tiempos dura una blanca?", "2", "1", "4", "3"],
    ["¿Cuántos tiempos dura una negra?", "1", "2", "4", "3"],
    ["¿Cuántos tiempos dura una redonda?", "4", "1", "2", "3"],
    ["Un sonido fuerte o suave es su…", "Intensidad", "Altura", "Timbre", "Duración"],
    ["Un sonido agudo o grave es su…", "Altura", "Intensidad", "Duración", "Color"],
    ["¿Qué suena más agudo?", "Un pajarito", "Un león", "Un tambor grande", "Un trueno"],
    ["¿Qué suena más grave?", "Un trueno", "Un silbato", "Un pajarito", "Un ratón"],
    ["Un grupo grande de músicos con muchos instrumentos es…", "Una orquesta", "Un dúo", "Un solista", "Un coro"],
    ["Un grupo de personas que cantan juntas es…", "Un coro", "Una orquesta", "Un pentagrama", "Un tambor"],
    ["El silencio en música significa…", "No suena nada", "Suena muy fuerte", "Suena agudo", "Se acaba la canción"],
    ["¿Qué instrumento tiene teclas blancas y negras?", "El piano", "La flauta", "El violín", "El tambor"],
    ["La jota es un baile típico de…", "Aragón", "Japón", "Alaska", "Brasil"],
    ["Con el violín se toca usando…", "Un arco", "Un palillo", "La boca", "Los pies"],
    ["La clave de sol se pone…", "Al principio del pentagrama", "Al final de la canción", "En el tambor", "En la flauta"],
  ],
  naturales: [
    ["¿Qué hacen los músculos?", "Mueven los huesos y el cuerpo", "Fabrican sangre", "Digieren la comida", "Respiran"],
    ["¿Cuál es un músculo?", "El bíceps", "El fémur", "El cráneo", "La tibia"],
    ["Los músculos y los huesos forman el aparato…", "Locomotor", "Digestivo", "Respiratorio", "Circulatorio"],
    ["¿Qué hueso está en la pierna?", "El fémur", "El cráneo", "La costilla", "El húmero"],
    ["¿Qué hueso está en el brazo?", "El húmero", "El fémur", "La tibia", "El cráneo"],
    ["Las costillas forman la…", "Caja torácica", "Columna", "Rodilla", "Mandíbula"],
    ["El conjunto de todos los huesos se llama…", "Esqueleto", "Músculo", "Órgano", "Aparato digestivo"],
    ["El músculo más importante, que nunca para, es…", "El corazón", "El bíceps", "El gemelo", "La lengua"],
    ["Los músculos se unen a los huesos con los…", "Tendones", "Dientes", "Pelos", "Pulmones"],
    ["La boca, el estómago y los intestinos son del aparato…", "Digestivo", "Respiratorio", "Circulatorio", "Locomotor"],
    ["La nariz, la tráquea y los pulmones son del aparato…", "Respiratorio", "Digestivo", "Excretor", "Locomotor"],
    ["El corazón, las venas y las arterias son del aparato…", "Circulatorio", "Respiratorio", "Digestivo", "Locomotor"],
    ["Los riñones y la vejiga son del aparato…", "Excretor", "Digestivo", "Respiratorio", "Circulatorio"],
    ["¿Para qué sirve el aparato digestivo?", "Para aprovechar la comida", "Para movernos", "Para pensar", "Para ver"],
    ["¿Para qué sirve el aparato respiratorio?", "Para tomar oxígeno del aire", "Para comer", "Para correr", "Para oír"],
    ["¿Para qué sirve el aparato circulatorio?", "Para llevar la sangre por el cuerpo", "Para respirar", "Para digerir", "Para oler"],
    ["Los riñones limpian…", "La sangre (y hacen el pis)", "Los dientes", "El aire", "Los huesos"],
    ["Después del estómago, la comida pasa al…", "Intestino", "Pulmón", "Corazón", "Riñón"],
    ["El tubo que lleva la comida de la boca al estómago es el…", "Esófago", "Tráquea", "Intestino", "Pulmón"],
    ["El tubo que lleva el aire a los pulmones es la…", "Tráquea", "Esófago", "Vena", "Arteria"],
    ["Cuando corremos mucho, el corazón late…", "Más rápido", "Más despacio", "Se para", "Igual"],
    ["¿Qué une dos huesos y nos deja doblar el cuerpo?", "Las articulaciones", "Los músculos", "Las venas", "Los dientes"],
    ["¿Qué animal es vertebrado (tiene huesos)?", "El perro", "La lombriz", "La medusa", "El caracol"],
    ["¿Qué animal es invertebrado?", "La mariposa", "El gato", "El águila", "La trucha"],
    ["Los mamíferos de pequeños se alimentan de…", "Leche de su madre", "Insectos", "Hierba", "Semillas"],
    ["¿Qué animal nace de un huevo?", "La gallina", "El perro", "La vaca", "El caballo"],
    ["¿Qué come un animal herbívoro?", "Plantas", "Carne", "Peces", "Insectos"],
    ["¿Qué come un animal carnívoro?", "Otros animales", "Hierba", "Frutas", "Piedras"],
    ["¿Cómo respiran los peces?", "Por branquias", "Por pulmones", "Por la piel", "Por la nariz"],
    ["¿Qué parte de la planta toma agua del suelo?", "La raíz", "La flor", "La hoja", "El fruto"],
    ["Las plantas fabrican su alimento con la luz del…", "Sol", "Luna", "Agua", "Viento"],
    ["¿Qué parte de la planta tiene las semillas?", "El fruto", "La raíz", "El tallo", "La hoja"],
    ["El agua congelada es…", "Hielo", "Vapor", "Lluvia", "Nube"],
    ["Cuando el agua hierve se convierte en…", "Vapor", "Hielo", "Nieve", "Arena"],
    ["¿En qué estado está el agua de un vaso?", "Líquido", "Sólido", "Gas", "Ninguno"],
    ["Una piedra está en estado…", "Sólido", "Líquido", "Gaseoso", "Vapor"],
    ["¿Qué necesitan los seres vivos para vivir?", "Agua", "Plástico", "Juguetes", "Televisión"],
    ["La seta, ¿es una planta?", "No, es un hongo", "Sí, es una planta", "Es un animal", "Es una piedra"],
    ["¿Qué animal es un reptil?", "La lagartija", "El conejo", "La rana", "El pato"],
    ["¿Qué animal es un anfibio?", "La rana", "La serpiente", "El ratón", "La paloma"],
    ["¿Qué animal es un ave?", "El águila", "El murciélago", "La abeja", "El delfín"],
    ["El delfín es un…", "Mamífero", "Pez", "Reptil", "Anfibio"],
    ["¿Qué atrae un imán?", "El hierro", "La madera", "El papel", "El plástico"],
    ["Para cuidar el planeta debemos…", "Reciclar", "Tirar basura al río", "Gastar mucha agua", "Dejar la luz encendida"],
    ["El papel se recicla en el contenedor…", "Azul", "Amarillo", "Verde", "Marrón"],
    ["Los envases de plástico van al contenedor…", "Amarillo", "Azul", "Verde", "Rojo"],
    ["El vidrio va al contenedor…", "Verde", "Azul", "Amarillo", "Gris"],
    ["Las plantas sueltan un gas que necesitamos para respirar:", "Oxígeno", "Humo", "Vapor", "Polvo"],
  ],
  sociales: [
    ["¿Cuál es la capital de Aragón?", "Zaragoza", "Huesca", "Teruel", "Madrid"],
    ["¿Cuántas provincias tiene Aragón?", "3", "2", "4", "5"],
    ["¿Cuál NO es una provincia de Aragón?", "Lleida", "Huesca", "Teruel", "Zaragoza"],
    ["¿Qué gran río pasa por Zaragoza?", "El Ebro", "El Tajo", "El Duero", "El Nilo"],
    ["¿Qué río pasa por Fraga?", "El Cinca", "El Ebro", "El Tajo", "El Segre"],
    ["¿En qué provincia está Fraga?", "Huesca", "Teruel", "Zaragoza", "Lleida"],
    ["¿Cómo se llaman las montañas del norte de Aragón?", "Los Pirineos", "Los Alpes", "Sierra Nevada", "Los Andes"],
    ["¿Cuál es la montaña más alta de los Pirineos?", "El Aneto", "El Moncayo", "El Everest", "El Teide"],
    ["¿Cuál es la capital de España?", "Madrid", "Barcelona", "Zaragoza", "Sevilla"],
    ["¿Quién dirige un ayuntamiento?", "El alcalde o la alcaldesa", "El rey", "El profesor", "El médico"],
    ["Por donde sale el sol se llama…", "Este", "Oeste", "Norte", "Sur"],
    ["¿Cuántos puntos cardinales hay?", "4", "2", "3", "6"],
    ["¿Qué instrumento nos indica el norte?", "La brújula", "El reloj", "El termómetro", "La regla"],
    ["¿Cuántas estaciones tiene el año?", "4", "2", "3", "12"],
    ["¿Qué estación va después del invierno?", "La primavera", "El otoño", "El verano", "Otra vez invierno"],
    ["¿Cuántos meses tiene un año?", "12", "10", "7", "52"],
    ["¿Cuántos días tiene una semana?", "7", "5", "10", "6"],
    ["¿Cómo se llama nuestro planeta?", "Tierra", "Marte", "Sol", "Luna"],
    ["El Sol es una…", "Estrella", "Planeta", "Luna", "Nube"],
    ["La Luna gira alrededor de…", "La Tierra", "Marte", "Las nubes", "Nadie"],
    ["El dibujo de un lugar visto desde arriba es un…", "Mapa o plano", "Retrato", "Cuento", "Calendario"],
    ["Un pueblo pequeño suele tener menos… que una ciudad", "Habitantes", "Cielo", "Sol", "Aire"],
    ["El semáforo en rojo significa…", "Parar", "Correr", "Cruzar", "Saltar"],
    ["¿Qué fiesta celebra Aragón el 23 de abril?", "San Jorge", "Navidad", "Carnaval", "Halloween"],
    ["El mar más cercano a Aragón es el…", "Mediterráneo", "Cantábrico", "Rojo", "Caribe"],
  ],
  catalan: [
    ["Com es diu «perro» en català?", "Gos", "Gat", "Peix", "Ocell"],
    ["Com es diu «gato» en català?", "Gat", "Gos", "Cavall", "Conill"],
    ["Com es diu «casa» en català?", "Casa", "Caseta", "Llar", "Pis"],
    ["Com es diu «agua» en català?", "Aigua", "Agua", "Aiga", "Aqua"],
    ["Com es diu «rojo» en català?", "Vermell", "Verd", "Blau", "Groc"],
    ["Com es diu «amarillo» en català?", "Groc", "Blanc", "Negre", "Lila"],
    ["Com es diu «azul» en català?", "Blau", "Groc", "Gris", "Rosa"],
    ["Quin color és «verd»?", "Verde", "Rojo", "Negro", "Blanco"],
    ["Com es diu «lunes» en català?", "Dilluns", "Dimarts", "Dijous", "Diumenge"],
    ["Com es diu «domingo» en català?", "Diumenge", "Dissabte", "Divendres", "Dimecres"],
    ["Quin dia va després de dimarts?", "Dimecres", "Dilluns", "Dijous", "Divendres"],
    ["Com es diu el número 5?", "Cinc", "Sis", "Quatre", "Set"],
    ["Com es diu el número 8?", "Vuit", "Nou", "Set", "Deu"],
    ["Com es diu «manzana» en català?", "Poma", "Pera", "Préssec", "Plàtan"],
    ["Com es diu «niño» en català?", "Nen", "Nan", "Niño", "Noi gran"],
    ["Com es diu «escuela» en català?", "Escola", "Escuela", "Escoleta", "Aula"],
    ["Què vol dir «bon dia»?", "Buenos días", "Buenas noches", "Adiós", "Gracias"],
    ["Què vol dir «gràcies»?", "Gracias", "Perdón", "Hola", "Adiós"],
    ["Què vol dir «adéu»?", "Adiós", "Hola", "Por favor", "Gracias"],
    ["Com es diu «mano» en català?", "Mà", "Peu", "Cap", "Ull"],
    ["Com es diu «cabeza» en català?", "Cap", "Mà", "Braç", "Cama"],
    ["Com es diu «pájaro» en català?", "Ocell", "Peix", "Gos", "Gat"],
    ["Com es diu «mesa» en català?", "Taula", "Cadira", "Llit", "Porta"],
    ["Com es diu «silla» en català?", "Cadira", "Taula", "Finestra", "Armari"],
    ["Com es diu «verano» en català?", "Estiu", "Hivern", "Tardor", "Primavera"],
    ["Com es diu «invierno» en català?", "Hivern", "Estiu", "Tardor", "Primavera"],
    ["Com es diu «mamá» en català?", "Mare", "Pare", "Avi", "Germà"],
  ],
  ingles: [
    ["How do you say «perro» in English?", "Dog", "Cat", "Bird", "Fish"],
    ["How do you say «gato» in English?", "Cat", "Dog", "Cow", "Pig"],
    ["What colour is «red»?", "Rojo", "Azul", "Verde", "Amarillo"],
    ["What colour is «blue»?", "Azul", "Rojo", "Negro", "Blanco"],
    ["How do you say «verde» in English?", "Green", "Grey", "Brown", "Pink"],
    ["How do you say «amarillo» in English?", "Yellow", "Orange", "Purple", "White"],
    ["What number is «seven»?", "7", "6", "9", "11"],
    ["What number is «twelve»?", "12", "20", "2", "11"],
    ["How do you say «tres» in English?", "Three", "Tree", "Two", "Ten"],
    ["How do you say «madre» in English?", "Mother", "Father", "Sister", "Brother"],
    ["How do you say «hermano» in English?", "Brother", "Sister", "Mother", "Baby"],
    ["What is «Monday»?", "Lunes", "Martes", "Domingo", "Viernes"],
    ["What is «Sunday»?", "Domingo", "Sábado", "Lunes", "Jueves"],
    ["How do you say «mano» in English?", "Hand", "Head", "Foot", "Arm"],
    ["How do you say «cabeza» in English?", "Head", "Hand", "Leg", "Nose"],
    ["What do you say in the morning?", "Good morning", "Good night", "Goodbye", "Thank you"],
    ["«How are you?» — ¿Qué respondes?", "I'm fine, thank you", "I'm seven", "It's red", "Goodbye"],
    ["«What's your name?» significa…", "¿Cómo te llamas?", "¿Cuántos años tienes?", "¿Dónde vives?", "¿Qué hora es?"],
    ["«How old are you?» significa…", "¿Cuántos años tienes?", "¿Cómo te llamas?", "¿Cómo estás?", "¿Qué color te gusta?"],
    ["How do you say «manzana» in English?", "Apple", "Banana", "Orange", "Pear"],
    ["How do you say «escuela» in English?", "School", "House", "Park", "Shop"],
    ["How do you say «libro» in English?", "Book", "Pen", "Bag", "Desk"],
    ["What is «big»?", "Grande", "Pequeño", "Rápido", "Bonito"],
    ["What is «happy»?", "Feliz", "Triste", "Enfadado", "Cansado"],
    ["How do you say «saltar» in English?", "Jump", "Run", "Swim", "Sleep"],
    ["How do you say «nadar» in English?", "Swim", "Jump", "Fly", "Eat"],
    ["How do you say «invierno» in English?", "Winter", "Summer", "Spring", "Autumn"],
  ],
};

// Mates: se inventan nuevas cada vez para que no se repitan
function preguntaMates() {
  const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const opciones = (bien, cerca) => {
    const s = new Set([bien]);
    let i = 0;
    while (s.size < 4 && i++ < 50) { const d = r(1, cerca) * (Math.random() < .5 ? -1 : 1); if (bien + d >= 0) s.add(bien + d); }
    return [...s].map(String);
  };
  // las sumas y restas llevando salen más a menudo
  const tipo = elegirTipo();
  let q, bien;
  switch (tipo) {
    case 0: { // suma llevando
      let a, b; do { a = r(100, 599); b = r(100, 399); } while ((a % 10) + (b % 10) < 10);
      bien = a + b; q = `Suma llevando: ¿cuánto es ${a} + ${b}?`; return [q, ...opcionesLlevando(bien, a, b, "+")]; }
    case 1: { // resta llevando
      let a, b; do { a = r(300, 999); b = r(100, a - 50); } while ((a % 10) >= (b % 10));
      bien = a - b; q = `Resta llevando: ¿cuánto es ${a} − ${b}?`; return [q, ...opcionesLlevando(bien, a, b, "-")]; }
    case 12: { let a, b; do { a = r(15, 79); b = r(15, 89 - a + 15); } while ((a % 10) + (b % 10) < 10 || a + b > 99);
      bien = a + b; q = `Suma llevando: ¿cuánto es ${a} + ${b}?`; return [q, ...opcionesLlevando(bien, a, b, "+")]; }
    case 13: { let a, b; do { a = r(30, 99); b = r(11, a - 5); } while ((a % 10) >= (b % 10));
      bien = a - b; q = `Resta llevando: ¿cuánto es ${a} − ${b}?`; return [q, ...opcionesLlevando(bien, a, b, "-")]; }
    case 14: { let a, b; do { a = r(120, 480); b = r(110, 450); } while ((a % 10) + (b % 10) < 10);
      bien = a + b; q = `En el cole hay ${a} niños y ${b} niñas. ¿Cuántos son en total?`; return [q, ...opcionesLlevando(bien, a, b, "+")]; }
    case 15: { let a, b; do { a = r(200, 900); b = r(100, a - 30); } while ((a % 10) >= (b % 10));
      bien = a - b; q = `Un libro tiene ${a} páginas y he leído ${b}. ¿Cuántas me quedan?`; return [q, ...opcionesLlevando(bien, a, b, "-")]; }
    case 2: case 3: { const a = r(2, 10), b = r(2, 10); bien = a * b; q = `¿Cuánto es ${a} × ${b}?`; return [q, ...opciones(bien, 6)]; }
    case 4: { const b = r(2, 9), c = r(2, 9); bien = c; q = `¿Cuánto es ${b * c} : ${b}?`; return [q, ...opciones(bien, 3)]; }
    case 5: { const p = r(3, 9), c = r(3, 9); bien = p * c; q = `Hay ${c} cajas con ${p} lápices cada una. ¿Cuántos lápices hay en total?`; return [q, ...opciones(bien, 6)]; }
    case 6: { const t = r(20, 60), g = r(5, t - 5); bien = t - g; q = `Tenía ${t} cromos y he regalado ${g}. ¿Cuántos me quedan?`; return [q, ...opciones(bien, 8)]; }
    case 7: { const n = r(2, 6) * 2, k = r(2, 5); bien = n * k / 2; q = `Repartimos ${n * k} caramelos entre 2 amigos a partes iguales. ¿Cuántos le tocan a cada uno?`; return [q, ...opciones(bien, 5)]; }
    case 8: { const n = r(1000, 9999); const c = Math.floor(n / 100) % 10; q = `En el número ${n}, ¿qué cifra está en las centenas?`; const s = new Set([c]); String(n).split("").forEach(x => s.add(+x)); let v = 0; while (s.size < 4) s.add(v++); return [q, ...[...s].slice(0, 4).map(String)]; }
    case 9: { const ops = [["un triángulo", 3], ["un cuadrado", 4], ["un pentágono", 5], ["un hexágono", 6]]; const [f, l] = ops[r(0, 3)]; return [`¿Cuántos lados tiene ${f}?`, String(l), ...[3, 4, 5, 6, 8].filter(x => x !== l).slice(0, 3).map(String)]; }
    case 10: { const ops = [["Media hora", "30 minutos", ["15 minutos", "60 minutos", "50 minutos"]], ["Una hora", "60 minutos", ["30 minutos", "100 minutos", "24 minutos"]], ["Un cuarto de hora", "15 minutos", ["25 minutos", "30 minutos", "4 minutos"]], ["Un metro", "100 centímetros", ["10 centímetros", "1000 centímetros", "50 centímetros"]], ["Un kilo", "1000 gramos", ["100 gramos", "10 gramos", "500 gramos"]], ["Un euro", "100 céntimos", ["10 céntimos", "50 céntimos", "1000 céntimos"]]]; const [a, b, m] = ops[r(0, ops.length - 1)]; return [`${a} son…`, b, ...m]; }
    default: { const a = r(10, 99), b = r(10, 99); if (a === b) return preguntaMates(); return [`¿Qué número es mayor?`, String(Math.max(a, b)), String(Math.min(a, b))]; }
  }
}

function elegirTipo() {
  const bolsa = [0, 0, 1, 1, 12, 13, 14, 15, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  return bolsa[Math.floor(Math.random() * bolsa.length)];
}
// respuestas incorrectas típicas: olvidarse de lo que se lleva
function opcionesLlevando(bien, a, b, op) {
  const s = new Set([bien]);
  s.add(op === "+" ? bien - 10 : bien + 10);                 // no se ha llevado la decena
  const u = op === "+" ? ((a % 10) + (b % 10)) % 10 : Math.abs((a % 10) - (b % 10));
  s.add(Math.floor(bien / 10) * 10 + (op === "+" ? ((a % 10) + (b % 10)) : u) % 100);
  let k = 1; while (s.size < 4) { s.add(bien + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (k > 2 ? 100 : 1)); k++; }
  return [...s].filter(x => x >= 0).slice(0, 4).map(String);
}

// Devuelve {asig, texto, opciones:[...], bien:"..."}
const usadas = {};
function sacarPregunta(asig) {
  let p;
  if (asig === "mates") p = preguntaMates();
  else {
    const lista = PREGUNTAS[asig];
    usadas[asig] = usadas[asig] || [];
    if (usadas[asig].length >= lista.length) usadas[asig] = [];
    let i;
    do { i = Math.floor(Math.random() * lista.length); } while (usadas[asig].includes(i));
    usadas[asig].push(i);
    p = lista[i];
  }
  const [texto, bien, ...malas] = p;
  const opciones = [bien, ...malas].sort(() => Math.random() - .5);
  return { asig, texto, opciones, bien };
}
