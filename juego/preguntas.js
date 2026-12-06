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
    ["¿Qué palabra es sinónimo de «bonito»?", "Precioso", "Feo", "Grande", "Rápido"],
    ["¿Qué palabra es sinónimo de «empezar»?", "Comenzar", "Terminar", "Parar", "Salir"],
    ["¿Qué palabra es sinónimo de «enorme»?", "Gigante", "Diminuto", "Corto", "Bajo"],
    ["¿Qué palabra es sinónimo de «rápido»?", "Veloz", "Lento", "Tranquilo", "Pesado"],
    ["¿Qué palabra es sinónimo de «cara»?", "Rostro", "Mano", "Pelo", "Pie"],
    ["¿Qué palabra es sinónimo de «hablar»?", "Charlar", "Callar", "Escuchar", "Dormir"],
    ["¿Qué palabra es sinónimo de «cansado»?", "Agotado", "Descansado", "Contento", "Despierto"],
    ["«Feliz» y «alegre» son…", "Sinónimos", "Antónimos", "Verbos", "Onomatopeyas"],
    ["«Frío» y «caliente» son…", "Antónimos", "Sinónimos", "Sujetos", "Onomatopeyas"],
    ["¿Cuál es el antónimo de «día»?", "Noche", "Tarde", "Sol", "Mañana"],
    ["¿Cuál es el antónimo de «lleno»?", "Vacío", "Completo", "Grande", "Mucho"],
    ["¿Cuál es el antónimo de «limpio»?", "Sucio", "Lavado", "Blanco", "Nuevo"],
    ["¿Cuál es el antónimo de «ganar»?", "Perder", "Jugar", "Vencer", "Correr"],
    ["¿Cuál es el antónimo de «encender»?", "Apagar", "Prender", "Abrir", "Subir"],
    ["¿Cuál es el antónimo de «rápido»?", "Lento", "Veloz", "Ligero", "Fuerte"],
    ["¿Cuál es el antónimo de «duro»?", "Blando", "Fuerte", "Pesado", "Firme"],
    ["¿Qué palabra es una onomatopeya?", "¡Guau!", "Perro", "Correr", "Bonito"],
    ["«Tic-tac» es la onomatopeya de…", "Un reloj", "Un gato", "La lluvia", "Un coche"],
    ["«¡Miau!» es la onomatopeya de…", "Un gato", "Un perro", "Una vaca", "Un pato"],
    ["«¡Muuu!» es la onomatopeya de…", "Una vaca", "Una oveja", "Un caballo", "Un cerdo"],
    ["«¡Ring, ring!» suena como…", "Un teléfono o un timbre", "Un perro", "El viento", "Una gallina"],
    ["«¡Achís!» es el ruido de…", "Un estornudo", "Una puerta", "Un tambor", "Un pájaro"],
    ["En «Mi hermana canta», ¿quién es el sujeto?", "Mi hermana", "Canta", "Mi", "Ninguno"],
    ["En «Los niños juegan en el parque», ¿cuál es el sujeto?", "Los niños", "Juegan", "En el parque", "El parque"],
    ["En «El gato duerme en el sofá», ¿cuál es el sujeto?", "El gato", "Duerme", "En el sofá", "El sofá"],
    ["El sujeto de una oración es…", "Quien hace la acción", "La acción", "El lugar", "Un adjetivo"],
    ["En «Lucas come una manzana», ¿cuál es el verbo?", "Come", "Lucas", "Manzana", "Una"],
    ["«Ayer jugué al fútbol». ¿En qué tiempo está el verbo?", "Pasado", "Presente", "Futuro", "No tiene verbo"],
    ["«Mañana iré a la piscina». ¿En qué tiempo está el verbo?", "Futuro", "Pasado", "Presente", "No tiene verbo"],
    ["«Ahora leo un cuento». ¿En qué tiempo está el verbo?", "Presente", "Pasado", "Futuro", "No tiene verbo"],
    ["¿Cuál es el verbo en pasado?", "Saltó", "Salta", "Saltará", "Saltar"],
    ["¿Cuál de estas palabras es un adjetivo?", "Valiente", "Valentía", "Correr", "Casa"],
    ["En «Un perro grande y peludo», ¿cuántos adjetivos hay?", "2", "1", "3", "0"],
    ["¿Qué adjetivo va bien con «la sopa»?", "Caliente", "Caliento", "Calentar", "Calor"],
    ["El adjetivo sirve para…", "Decir cómo es algo", "Decir una acción", "Decir un nombre", "Preguntar"],
    ["«Corremos», ¿quién lo hace?", "Nosotros", "Yo", "Ellos", "Tú"],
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
    ["I ___ eight years old.", "am", "is", "are", "be"],
    ["She ___ my sister.", "is", "am", "are", "be"],
    ["They ___ happy.", "are", "is", "am", "be"],
    ["We ___ at school.", "are", "is", "am", "be"],
    ["The dog ___ big.", "is", "are", "am", "be"],
    ["A fish ___ swim. (Un pez sabe nadar)", "can", "can't", "has", "is"],
    ["A dog ___ fly. (Un perro no puede volar)", "can't", "can", "has", "are"],
    ["Birds ___ fly.", "can", "can't", "is", "am"],
    ["I ___ got a brother.", "have", "has", "is", "am"],
    ["He ___ got a red bike.", "has", "have", "are", "am"],
    ["My cat ___ got green eyes.", "has", "have", "are", "can"],
    ["What day comes after Monday?", "Tuesday", "Wednesday", "Sunday", "Friday"],
    ["What day comes before Friday?", "Thursday", "Saturday", "Monday", "Tuesday"],
    ["What month comes after March?", "April", "May", "February", "June"],
    ["What month comes before December?", "November", "January", "October", "September"],
    ["¿Cómo se dice «enero» en inglés?", "January", "June", "July", "Monday"],
    ["¿Cómo se dice «agosto» en inglés?", "August", "April", "October", "Autumn"],
    ["How do you say «pie» in English?", "Foot", "Leg", "Hand", "Knee"],
    ["How do you say «rodilla» in English?", "Knee", "Neck", "Nose", "Ear"],
    ["How do you say «hombro» in English?", "Shoulder", "Elbow", "Mouth", "Toe"],
    ["How do you say «ojos» in English?", "Eyes", "Ears", "Teeth", "Hair"],
    ["«Sad» significa…", "Triste", "Contento", "Enfadado", "Asustado"],
    ["«Angry» significa…", "Enfadado", "Cansado", "Feliz", "Sorprendido"],
    ["«Scared» significa…", "Asustado", "Aburrido", "Feliz", "Hambriento"],
    ["«Tired» significa…", "Cansado", "Triste", "Enfadado", "Contento"],
    ["How do you say «sorprendido» in English?", "Surprised", "Scared", "Sad", "Sleepy"],
    ["The ball is ___ the box. (dentro)", "in", "on", "under", "after"],
    ["The cat is ___ the table. (encima)", "on", "in", "under", "before"],
    ["The shoes are ___ the bed. (debajo)", "under", "on", "in", "after"],
    ["«Before» significa…", "Antes", "Después", "Debajo", "Encima"],
    ["«After» significa…", "Después", "Antes", "Dentro", "Encima"],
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
  return preguntaMatesTipo(elegirTipo());
}
function preguntaMatesTipo(tipo) {
  const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const opciones = (bien, cerca) => {
    const s = new Set([bien]);
    let i = 0;
    while (s.size < 4 && i++ < 50) { const d = r(1, cerca) * (Math.random() < .5 ? -1 : 1); if (bien + d >= 0) s.add(bien + d); }
    return [...s].map(String);
  };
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
    case 16: case 17: return preguntaReloj("es");
    case 18: case 19: return preguntaEuros();
    case 20: case 21: return problemaLargo();
    default: { const a = r(10, 99), b = r(10, 99); if (a === b) return preguntaMates(); return [`¿Qué número es mayor?`, String(Math.max(a, b)), String(Math.min(a, b))]; }
  }
}

function elegirTipo() {
  // sin divisiones (4 y 7): aún no las han dado
  const bolsa = [0, 0, 1, 1, 12, 13, 14, 15, 2, 3, 5, 6, 8, 9, 10, 11, 16, 16, 17, 18, 18, 19, 20, 21];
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

// ---- horas en el reloj de agujas ----
const NUM_ES = ["doce", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce"];
const NUM_EN = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const MIN_ES = { 5: "cinco", 10: "diez", 20: "veinte", 25: "veinticinco" };
function horaES(h, m) {
  const art = x => (x % 12 === 1 ? "La " : "Las ") + NUM_ES[x % 12];
  if (m === 0) return art(h) + " en punto";
  if (m === 15) return art(h) + " y cuarto";
  if (m === 30) return art(h) + " y media";
  if (m === 45) return art(h + 1) + " menos cuarto";
  if (m < 30) return art(h) + " y " + MIN_ES[m];
  return art(h + 1) + " menos " + MIN_ES[60 - m];
}
function horaEN(h, m) {
  const n = x => NUM_EN[x % 12];
  if (m === 0) return `It's ${n(h)} o'clock`;
  if (m === 15) return `It's quarter past ${n(h)}`;
  if (m === 30) return `It's half past ${n(h)}`;
  return `It's quarter to ${n(h + 1)}`;
}
function preguntaReloj(idioma) {
  const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const h = r(1, 12);
  const m = idioma === "en" ? [0, 15, 30, 45][r(0, 3)] : (Math.random() < .7 ? [0, 15, 30, 45][r(0, 3)] : [5, 10, 20, 25, 35, 40, 50, 55][r(0, 7)]);
  const f = idioma === "en" ? horaEN : horaES;
  const bien = f(h, m), s = new Set([bien]);
  const otros = [[h, (m + 30) % 60], [h % 12 + 1, m], [(h + 10) % 12 + 1, m], [h, m === 15 ? 45 : m === 45 ? 15 : (m + 15) % 60]];
  // confundir las agujas: leer la corta como minutos
  if (m % 5 === 0 && m > 0) otros.unshift([m / 5 || 12, (h % 12) * 5]);
  for (const [a, b] of otros) { if (s.size >= 4) break; if (idioma === "en" && b % 15) continue; s.add(f(a, b)); }
  const p = [idioma === "en" ? "What time is it?" : "¿Qué hora marca el reloj?", ...s];
  p.reloj = { h, m };
  return p;
}
// ---- euros ----
const eur = c => (c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2).replace(".", ",")) + " €";
function preguntaEuros() {
  const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const cosas = ["un bocadillo", "un cuaderno", "un zumo", "un balón", "un libro", "unas pinturas", "un helado", "un yoyó"];
  const opc = (bien, paso) => { const s = new Set([bien]); let k = 1; while (s.size < 4) { const v = bien + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * paso; if (v > 0) s.add(v); k++; } return [...s].map(eur); };
  switch (r(0, 4)) {
    case 0: { const tengo = r(2, 10) * 100, precio = r(5, tengo / 10 - 1) * 10; return [`Tengo ${eur(tengo)} y compro ${cosas[r(0, 7)]} que cuesta ${eur(precio)}. ¿Cuánto me sobra?`, ...opc(tengo - precio, 50)]; }
    case 1: { const a = r(3, 25) * 10, b = r(3, 25) * 10; return [`${cosas[r(0, 7)][0].toUpperCase() + cosas[r(0, 7)].slice(1)} cuesta ${eur(a)} y ${cosas[r(0, 7)]} ${eur(b)}. ¿Cuánto cuesta todo junto?`, ...opc(a + b, 50)]; }
    case 2: { const mon = [[50, "50 céntimos"], [20, "20 céntimos"], [10, "10 céntimos"], [200, "2 euros"]][r(0, 3)], total = mon[0] * r(2, 10); return [`¿Cuántas monedas de ${mon[1]} necesito para tener ${eur(total)}?`, ...[total / mon[0], total / mon[0] + 1, total / mon[0] - 1, total / mon[0] + 2].map(String)]; }
    case 3: { const p = r(2, 9) * 50, n = r(2, 4); return [`Un cromo cuesta ${eur(p)}. ¿Cuánto cuestan ${n} cromos?`, ...opc(p * n, 50)]; }
    default: { const b = [5, 10, 20][r(0, 2)]; return [`¿Cuántos céntimos hay en ${b} euros?`, String(b * 100), String(b * 10), String(b * 1000), String(b + 100)]; }
  }
}

// ---- problemas de dos pasos ----
function problemaLargo() {
  const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const nombres = ["Pedro", "Lucía", "Lucas", "Martina", "Hugo", "Sara", "Leo", "Vera"], n = nombres[r(0, 7)];
  const t = r(0, 5);
  let q, bien;
  if (t === 0) { const a = r(4, 12), b = r(3, 10), c = r(1, a - 1); bien = a + b - c; q = `${n} tiene ${a} manzanas y ${b} peras. Si se le pudren ${c} manzanas, ¿cuántas piezas de fruta le quedan?`; }
  else if (t === 1) { const a = r(10, 30), b = r(5, 15), c = r(3, 12); bien = a - b + c; q = `En el autobús van ${a} personas. En una parada bajan ${b} y suben ${c}. ¿Cuántas personas van ahora?`; }
  else if (t === 2) { const c = r(3, 6), p = r(4, 8), d = r(2, 9); bien = c * p - d; q = `${n} compra ${c} paquetes de ${p} cromos y regala ${d}. ¿Cuántos cromos le quedan?`; }
  else if (t === 3) { const a = r(12, 40), b = r(5, 20); bien = a + a + b; q = `${n} lee ${a} páginas el lunes, las mismas el martes, y ${b} el miércoles. ¿Cuántas páginas ha leído en total?`; }
  else if (t === 4) { const e = r(3, 6), g = r(2, 5), x = r(1, e * g - 1); bien = e * g - x; q = `En clase hay ${e} mesas con ${g} niños en cada una. Hoy faltan ${x}. ¿Cuántos niños hay hoy en clase?`; }
  else { const a = r(20, 50), b = r(2, 5); bien = a * b + r(0, 0); const q2 = r(5, 15); bien = a * b - q2; q = `Una caja tiene ${a} galletas. Compramos ${b} cajas y nos comemos ${q2}. ¿Cuántas galletas quedan?`; }
  const s = new Set([bien]); let k = 1; while (s.size < 4) { const v = bien + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * r(1, 3); if (v >= 0) s.add(v); k++; }
  return [q, ...[...s].map(String)];
}
// ---- ejercicio de 5 cuentas: sumas y restas llevando y problemas largos ----
function sacarCuenta() {
  const tipos = [0, 1, 12, 13, 2, 3];
  let p;
  if (Math.random() < .25) p = problemaLargo();
  else { const t = tipos[Math.floor(Math.random() * tipos.length)]; p = preguntaMatesTipo(t); }
  const [texto, bien, ...malas] = p;
  return { asig: "mates", texto, opciones: [bien, ...malas].sort(() => Math.random() - .5), bien };
}
// ---- unir parejas ----
const UNIR = {
  lengua: [
    { titulo: "Une cada palabra con su contrario (antónimo)", pares: [["alto", "bajo"], ["grande", "pequeño"], ["frío", "caliente"], ["día", "noche"], ["abrir", "cerrar"], ["rápido", "lento"], ["alegre", "triste"], ["lleno", "vacío"], ["limpio", "sucio"], ["encender", "apagar"], ["entrar", "salir"], ["mucho", "poco"], ["duro", "blando"], ["ganar", "perder"]] },
    { titulo: "Une cada palabra con su sinónimo (significa lo mismo)", pares: [["contento", "alegre"], ["rápido", "veloz"], ["bonito", "precioso"], ["empezar", "comenzar"], ["cara", "rostro"], ["enorme", "gigante"], ["coger", "agarrar"], ["hablar", "charlar"], ["mirar", "observar"], ["cansado", "agotado"]] },
    { titulo: "Une cada animal con su onomatopeya", pares: [["perro", "guau"], ["gato", "miau"], ["vaca", "muuu"], ["pato", "cuac"], ["gallo", "quiquiriquí"], ["oveja", "beee"], ["rana", "croac"], ["pollito", "pío pío"]] },
  ],
  ingles: [
    { titulo: "Match the English word with its meaning", pares: [["dog", "perro"], ["cat", "gato"], ["red", "rojo"], ["happy", "feliz"], ["sad", "triste"], ["hand", "mano"], ["head", "cabeza"], ["book", "libro"], ["apple", "manzana"], ["school", "escuela"], ["under", "debajo"], ["on", "encima"], ["in", "dentro"], ["angry", "enfadado"], ["tired", "cansado"]] },
    { titulo: "Match the days and months", pares: [["Monday", "lunes"], ["Tuesday", "martes"], ["Wednesday", "miércoles"], ["Thursday", "jueves"], ["Friday", "viernes"], ["Saturday", "sábado"], ["Sunday", "domingo"], ["January", "enero"], ["March", "marzo"], ["July", "julio"], ["October", "octubre"]] },
  ],
  catalan: [
    { titulo: "Uneix cada paraula catalana amb el castellà", pares: [["gos", "perro"], ["gat", "gato"], ["poma", "manzana"], ["taula", "mesa"], ["cadira", "silla"], ["vermell", "rojo"], ["groc", "amarillo"], ["dilluns", "lunes"], ["ocell", "pájaro"], ["aigua", "agua"], ["mà", "mano"], ["cap", "cabeza"], ["hivern", "invierno"], ["estiu", "verano"]] },
  ],
  cuerpo: [
    { titulo: "Une cada órgano con lo que hace", pares: [["corazón", "bombea la sangre"], ["pulmones", "respirar"], ["estómago", "digerir la comida"], ["cerebro", "pensar y mandar"], ["ojos", "ver"], ["oídos", "oír"], ["nariz", "oler"], ["lengua", "saborear"], ["músculos", "mover el cuerpo"], ["riñones", "limpiar la sangre"]] },
  ],
  naturales: [
    { titulo: "Une cada animal con su grupo", grupos: [["mamífero", ["perro", "delfín", "caballo", "murciélago"]], ["ave", ["águila", "gallina", "pingüino", "loro"]], ["anfibio", ["rana", "sapo", "salamandra"]], ["reptil", ["lagartija", "serpiente", "tortuga", "cocodrilo"]], ["pez", ["trucha", "tiburón", "sardina", "salmón"]]] },
    { titulo: "Une cada parte con su aparato", grupos: [["aparato digestivo", ["estómago", "intestino", "esófago"]], ["aparato respiratorio", ["pulmones", "tráquea"]], ["aparato circulatorio", ["corazón", "venas", "arterias"]], ["aparato locomotor", ["huesos", "músculos"]], ["aparato excretor", ["riñones", "vejiga"]]] },
  ],
  musica: [
    { titulo: "Une cada nota con la que va después", pares: [["do", "re"], ["re", "mi"], ["mi", "fa"], ["fa", "sol"], ["sol", "la"], ["la", "si"]] },
    { titulo: "Une cada figura con lo que dura", pares: [["redonda", "4 tiempos"], ["blanca", "2 tiempos"], ["negra", "1 tiempo"], ["corchea", "medio tiempo"]] },
  ],
  sociales: [
    { titulo: "Une cada cosa con lo que es", pares: [["Zaragoza", "capital de Aragón"], ["Ebro", "río"], ["Aneto", "montaña"], ["Sol", "estrella"], ["Luna", "satélite"], ["brújula", "marca el norte"], ["alcalde", "dirige el ayuntamiento"], ["Huesca", "provincia"], ["mapa", "dibujo visto desde arriba"]] },
  ],
  mates: [{ titulo: "Une cada multiplicación con su resultado", mates: true }],
};
function sacarUnir(asig) {
  const lista = UNIR[asig], u = lista[Math.floor(Math.random() * lista.length)];
  let pares;
  if (u.grupos) pares = u.grupos.map(([g, animales]) => [animales[Math.floor(Math.random() * animales.length)], g]);
  else if (u.mates) {
    const usados = new Set(); pares = [];
    while (pares.length < 5) { const a = 2 + Math.floor(Math.random() * 9), b = 2 + Math.floor(Math.random() * 9); if (usados.has(a * b)) continue; usados.add(a * b); pares.push([`${a} × ${b}`, String(a * b)]); }
  } else {
    const derechas = new Set(); pares = [];
    for (const p of u.pares.slice().sort(() => Math.random() - .5)) { if (pares.length >= 5) break; if (derechas.has(p[1])) continue; derechas.add(p[1]); pares.push(p); }
  }
  return { titulo: u.titulo, pares: pares.sort(() => Math.random() - .5).slice(0, 5) };
}

// Devuelve {asig, texto, opciones:[...], bien:"..."}
const usadas = {};
function sacarPregunta(asig) {
  let p;
  if (asig === "mates") p = preguntaMates();
  else if (asig === "ingles" && Math.random() < .2) p = preguntaReloj("en");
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
  return { asig, texto, opciones, bien, reloj: p.reloj };
}
