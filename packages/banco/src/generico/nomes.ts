import { gerarNome, type Rng } from "@newbras/engine";

/**
 * Nomes inventados para os jogadores que, na fonte, são reais. As listas são maiores que as do
 * gerador do motor, porque aqui caem os elencos das ligas principais: repetir "Smith" em todo
 * clube inglês tira a graça. Mexer nelas não muda os jogadores gerados pelo motor.
 */
const LISTAS: Readonly<Record<string, readonly [nomes: string, sobrenomes: string]>> = {
  "pt-br": [
    "Alan Anderson Augusto Breno Bernardo Cauã Cleiton Danilo Davi Denilson Edson Emerson Erick Everton Fabrício Gilson Heitor Hugo Iago Ítalo Jonas Juninho Kauê Leonardo Luciano Maicon Marcelo Murilo Nathan Otávio Patrick Pablo Ramon Robson Ruan Samuel Tales Tiago Ueslei Valdir Vitor Washington Xavier Yago Zeca",
    "Abreu Aguiar Amaral Andrade Antunes Assis Azevedo Barreto Bastos Bezerra Borges Brandão Brito Bueno Camargo Chaves Coelho Couto Cunha Damasceno Duarte Esteves Fagundes Farias Figueiredo Fontes França Furtado Galvão Garcia Goulart Guedes Leal Leite Macedo Machado Maciel Marques Matos Medeiros Melo Menezes Miranda Moraes Mota Muniz Neves Nunes Pacheco Paiva Peixoto Pimentel Prado Queiroz Ramos Rezende Sampaio Sales Siqueira Tavares Toledo Vasconcelos Vilela Xavier",
  ],
  pt: [
    "Afonso Alexandre André António Bruno Daniel David Dinis Duarte Eduardo Fábio Filipe Gabriel Gil Guilherme Henrique Ivo Jorge José Leandro Luís Manuel Marco Martim Mário Nélson Paulo Rafael Renato Rodrigo Salvador Samuel Simão Telmo Tomé Vasco Xavier",
    "Abrantes Aires Alves Amorim Araújo Azevedo Baptista Barbosa Barros Bastos Brito Cabral Caldeira Campos Cardoso Correia Cruz Cunha Domingues Duarte Esteves Faria Figueira Fonseca Freitas Garcia Guerreiro Leal Leitão Lima Macedo Machado Magalhães Marinho Martins Melo Moreira Moura Nogueira Nunes Oliveira Pacheco Paiva Pinto Pires Queirós Rebelo Reis Ribeiro Rodrigues Santos Seabra Serra Soares Sousa Valente Vaz Vieira",
  ],
  es: [
    "Aarón Aitor Alberto Álex Andrés Ángel Antonio Arnau Asier Bruno César Cristian David Diego Eduardo Enrique Eric Fernando Gabriel Gerard Gonzalo Guillermo Héctor Ignacio Isaac Israel Iván Jaime Joan Jon José Juan Lucas Luis Manuel Marc Mario Mateo Miguel Nacho Óscar Pau Pol Roberto Rubén Samuel Víctor Xabi",
    "Aguilar Alonso Álvarez Arias Aranda Ávila Ballester Beltrán Benítez Blanco Bravo Caballero Cabrera Calvo Campos Cano Carrasco Castro Cortés Crespo Cruz Delgado Duran Escudero Esteban Ferrer Flores Fuentes Gallardo Gallego Garrido Giménez Guerrero Hidalgo Ibáñez Izquierdo Lara León Lozano Marín Márquez Medina Méndez Molina Montero Mora Nieto Núñez Ochoa Pardo Pascual Pastor Prieto Ramos Rey Reyes Rivas Rojas Rubio Sáez Santana Santiago Santos Soler Soto Suárez Vega Vicente Vidal",
  ],
  "es-am": [
    "Alan Alejandro Alexis Ángel Axel Bautista Braian Bruno Camilo Carlos César Cristian Damián Daniel David Eduardo Emanuel Emiliano Enzo Esteban Ezequiel Fabián Federico Felipe Fernando Gabriel Germán Gerónimo Gustavo Hernán Iván Jaime Javier Jesús Jonathan Jorge José Juan Julián Leandro Leonel Lucas Marcelo Marcos Martín Maximiliano Miguel Milton Néstor Pablo Ramiro Ramón Rubén Santino Thiago Valentín Víctor Yeison",
    "Aguilar Aguirre Alarcón Alvarado Aranda Arce Arias Ávila Báez Barrios Blanco Bravo Bustos Cáceres Cárdenas Cardozo Carrizo Castillo Cisneros Contreras Córdoba Coronel Correa Cortés Cuéllar Delgado Domínguez Duarte Escobar Espinoza Farías Figueroa Flores Franco Fuentes Gallardo Garay Giménez Godoy Guerrero Gutiérrez Guzmán Ibarra Jiménez Juárez Ledesma Leiva Lozano Lucero Luna Maldonado Mansilla Mendoza Miranda Montoya Morales Moreno Moya Muñoz Navarro Núñez Ojeda Olivera Orellana Ortiz Pacheco Paredes Parra Paz Peralta Pereyra Pineda Ponce Quintero Quiroga Ramos Restrepo Reyes Rivera Robles Rolón Salazar Salinas Sandoval Segovia Silva Soto Suárez Toledo Torres Valdez Valencia Vega Velázquez Vera Villalba Zapata Zárate",
  ],
  en: [
    "Aaron Adam Aidan Alex Alfie Archie Ashley Bradley Brandon Cameron Carl Christian Craig Daniel Darren David Dominic Dylan Elliot Finley Freddie Gareth Gavin George Harvey Isaac Jake Jamie Joel Joseph Josh Jude Kieran Kyle Lee Leo Lewis Louis Luke Matt Max Michael Nathan Noah Owen Patrick Paul Reece Rhys Robbie Ross Scott Sean Seb Simon Spencer Stephen Toby Tom Will Zach",
    "Abbott Allen Andrews Archer Armstrong Atkinson Bailey Barker Barnes Bates Bennett Berry Bishop Blake Booth Bradley Brooks Burgess Burke Burton Butler Byrne Campbell Carr Carter Chapman Clark Coleman Collins Cook Cross Cunningham Curtis Davies Dawson Dixon Doyle Duncan Elliott Ellis Evans Fisher Fletcher Ford Foster Fox Francis Freeman Gardner George Gibson Gilbert Gordon Graham Grant Griffiths Hamilton Harding Harper Harrison Hart Harvey Hawkins Henderson Higgins Holmes Hopkins Howard Hudson Hunt Hunter Jackson Jenkins Kelly Kennedy King Knight Lambert Lawrence Lawson Lewis Lloyd Marshall Mason Matthews Miller Mills Mitchell Moore Morgan Murphy Murray Newman Nicholls Palmer Parker Parsons Payne Pearce Pearson Perry Phillips Porter Powell Price Quinn Reid Reynolds Richards Riley Roberts Rogers Ross Russell Saunders Scott Sharp Shaw Simpson Slater Spencer Stevens Stewart Stone Sullivan Sutton Thomas Townsend Tucker Walsh Watson Watts Webb Webster Wells West White Wilkinson Woods Young",
  ],
  fr: [
    "Alexandre Alexis Amine Anthony Arthur Axel Bastien Baptiste Corentin Damien Dimitri Dylan Enzo Étienne Fabien Gaël Gabriel Guillaume Jérémy Joris Julien Kevin Léo Loïc Lorenzo Louis Mathieu Maxence Maxime Mehdi Nathan Nicolas Noah Olivier Pierre Quentin Rayan Rémi Romain Samuel Sébastien Thibault Tristan Valentin Victor William Yanis Yohan",
    "André Arnaud Aubert Barbier Baron Barre Benoit Berger Besson Blanchard Boucher Bouvier Boyer Brun Carpentier Charpentier Chevalier Clément Colin Collet Cousin Denis Deschamps Devaux Dumas Dumont Dupuis Fabre Faure Fernandez Fleury Fontaine Fournier Gaillard Garnier Gauthier Gautier Gérard Germain Giraud Guérin Guillot Henry Hubert Humbert Jacquet Joly Lacroix Lambert Langlois Leblanc Leclerc Lecomte Legrand Lemaire Lemoine Lopez Lucas Marchand Marie Marty Masson Mathieu Mercier Meunier Meyer Millet Morel Moulin Muller Nicolas Noël Olivier Paris Perrin Perrot Picard Pierre Poirier Prévost Renard Renaud Rey Rivière Robin Rolland Roussel Roy Royer Schmitt Vidal Vincent",
  ],
  it: [
    "Alberto Alessio Angelo Antonio Carlo Christian Cristian Daniele Dario Diego Domenico Edoardo Elia Emanuele Enrico Fabio Filippo Francesco Gabriele Giorgio Giovanni Giulio Giuseppe Jacopo Leonardo Luigi Marcello Mario Mattia Mauro Michele Mirko Niccolò Paolo Pietro Raffaele Roberto Salvatore Samuele Sebastiano Sergio Tommaso Valerio Vincenzo",
    "Amato Barbieri Barone Basile Battaglia Bellini Benedetti Bernardi Bianco Caputo Carbone Castelli Cattaneo Coppola Costantini D'Angelo De Rosa De Santis Donati Farina Ferrara Ferraro Ferri Fiore Franco Gatti Gentile Giuliani Grassi Grasso Guerra Leone Longo Mancini Mariani Marini Martinelli Martini Mazza Messina Milani Monti Morelli Negri Neri Orlando Pagano Palmieri Palumbo Parisi Pellegrini Piras Ricci Riva Rizzi Rossetti Ruggiero Sala Sanna Santoro Serra Silvestri Sorrentino Testa Valentini Villa Vitale Vitali",
  ],
  de: [
    "Adrian Alexander Andreas Bastian Ben Christian Christoph Daniel David Dennis Dominik Elias Emil Erik Fabian Finn Hannes Henrik Jakob Jannik Jonathan Kevin Konstantin Lennart Linus Louis Luca Marcel Marius Marvin Mats Matthias Max Michael Moritz Nico Nils Noah Oliver Pascal Patrick Paul Philipp Robin Sebastian Simon Stefan Sven Tim Tom Yannick",
    "Albrecht Arnold Bauer Baumann Beck Berger Bergmann Böhm Brandt Busch Dietrich Ebert Engel Fiedler Frank Franke Friedrich Fuchs Graf Groß Günther Haas Hahn Heinrich Hermann Herrmann Horn Huber Jäger Jung Kaiser Keller Köhler König Krämer Kraus Krause Kuhn Kühn Lange Lang Lehmann Lorenz Ludwig Maier Martin Mayer Möller Otto Peters Pfeiffer Pohl Roth Sauer Schäfer Scholz Schreiber Schröder Schubert Schulte Schuster Seidel Simon Sommer Stein Thomas Vogel Vogt Voigt Walter Weiß Werner Winkler Winter Ziegler",
  ],
  nl: [
    "Alexander Bas Bjorn Bob Calvin Daniel David Davy Dennis Dirk Finn Floris Frank Gijs Guus Jan Jasper Jelle Jens Jeroen Jordy Julian Kees Kevin Lucas Luuk Maarten Mark Martijn Max Mees Mike Mitchell Niek Niels Noah Olivier Pieter Pim Rick Rik Robin Roy Sander Siebe Stijn Tim Tom Wessel Wouter",
    "van Beek van den Bosch Brouwer van Dam Dijkstra van Doorn van der Heijden van den Heuvel Hoekstra Huisman Jacobs Janssen de Bruin de Haan de Lange de Wit Koster Kuiper Kuijpers van der Laan Maas van der Meer Molenaar Post Postma Prins Sanders Schouten van der Veen Veenstra Verbeek Verhoeven Vermeulen van Vliet Willems de Wilde Wouters Claes Goossens Hermans Lemmens Maes Mertens Michiels Pauwels Segers Smets Stevens Timmermans Wauters",
  ],
  tr: [
    "Abdullah Ali Alper Anıl Barış Berk Berkay Can Cem Deniz Doğukan Efe Ege Emir Enes Erdem Eren Furkan Gökhan Halil Hasan Hüseyin İbrahim İsmail Kadir Koray Levent Mert Metin Murat Oğuz Onur Orhan Selim Semih Serdar Taylan Tolga Umut Volkan Yasin",
    "Acar Aksoy Aktaş Akın Aktürk Alkan Altun Arıkan Avcı Ateş Başaran Bayrak Bozkurt Bulut Can Ceylan Coşkun Çakır Duman Ekinci Erdoğan Eren Erkan Genç Güler Gündüz Güneş Işık Kahraman Karaca Karataş Kaplan Keskin Koç Korkmaz Kurt Özcan Özer Özkan Polat Sarı Sevim Şen Şimşek Taş Tekin Toprak Tuna Turan Uçar Uysal Ünal Yavuz Yüksel",
  ],
  ar: [
    "Abdulaziz Abdulrahman Adel Ahmed Amine Anas Ayman Ayoub Bader Bilal Hamad Hamza Hicham Hussein Ibrahim Ismail Jassim Karim Mahdi Mahmoud Majed Mansour Mehdi Mohamed Mourad Mubarak Mustafa Nabil Nasser Othman Rachid Riyad Saad Saeed Sami Soufiane Tarek Turki Walid Youssef Zakaria Ziad",
    "Abbas Abdallah Al-Amri Al-Asmari Al-Attar Al-Dosari Al-Fahad Al-Farsi Al-Hajri Al-Hashimi Al-Khaldi Al-Khatib Al-Malki Al-Mansouri Al-Najjar Al-Omari Al-Qadi Al-Rumaihi Al-Saleh Al-Sayed Al-Sulaiti Al-Tamimi Al-Yami Amrani Bakkali Belkacem Benali Benjelloun Bennani Bouazza Boumediene Chafik Cherkaoui Daoudi El Alami El Idrissi Fadel Farouk Ghanem Haddad Hamdi Hilali Kaddouri Kassem Lahlou Mansouri Mokhtar Naciri Rahmani Saidi Tahiri Zerouali Ziani",
  ],
  ja: [
    "Aoi Daiki Eiji Gaku Genki Hajime Haruki Haruto Hayato Hikaru Hiroto Itsuki Jun Kaito Kazuki Keita Keito Kenji Kento Kohei Kota Kosuke Makoto Masaki Mizuki Naoki Naoto Ren Rikuto Ryo Ryoma Ryota Satoshi Seiya Shinji Shogo Shota Sora Sota Taiga Taiki Tatsuya Tomoki Toru Tsubasa Yamato Yosuke Yuji Yuki Yuma Yusuke",
    "Abe Aoki Arai Endo Fujii Fujita Fukuda Goto Hara Harada Hasegawa Hashimoto Hirano Honda Iida Ikeda Imai Ishida Ishii Ishikawa Ito Iwasaki Kaneko Kawaguchi Kikuchi Kojima Kondo Maeda Maruyama Masuda Matsuda Matsui Matsumoto Miura Miyamoto Miyazaki Morita Murakami Murata Nakajima Nakano Nakayama Nishimura Noguchi Nomura Ogawa Okada Okamoto Ono Ota Otsuka Saito Sakai Sakamoto Sasaki Shibata Sugiyama Takagi Takeda Takeuchi Tamura Uchida Ueda Ueno Wada Yamaguchi Yamashita Yokoyama",
  ],
  ko: [
    "Bo-kyung Chan-woo Chang-min Dae-won Do-yoon Eun-ho Geon-woo Gi-hun Hae-seong Han-bin Hee-chan Hyeon-seok Hyun-jun Ja-cheol Jae-hyun Jae-won Ji-ho Ji-sung Jin-woo Joon-young Jun-seo Kang-min Ki-hoon Kwang-min Kyung-ho Min-gyu Min-jae Sang-ho Sang-min Seo-jun Seung-min Si-woo Sung-jin Tae-hyun Tae-woo Won-jun Woo-jin Yong-jae Young-jun Yu-min",
    "Ahn An Bae Baek Byun Cha Chae Choi Chung Gil Gu Ha Han Heo Hong Jeon Jin Jo Ju Ko Kwon Ma Min Moon Na Nam Noh Oh Paik Ryu Seo Shin Sim Song Sung Woo Yang Yeo Yoo Yu",
  ],
  nordico: [
    "Aksel Albert Albin Alexander Andreas August Benjamin Christian Daniel David Eirik Erik Filip Frederik Fredrik Hampus Henrik Hugo Isak Jacob Jakob Jens Jesper Joakim Jonas Kasper Lars Linus Lucas Lukas Mads Malte Marcus Martin Mathias Morten Nicklas Noah Ola Oliver Oskar Ossi Rasmus Sebastian Simon Sander Theo Tobias Victor William",
    "Aas Ahlström Andersen Arnesen Bakke Berglund Bergström Björk Blomqvist Bjerre Christensen Dahlberg Eklund Eriksen Eriksson Frandsen Gustafsson Haugen Hedlund Henriksen Holmberg Holmgren Isaksson Iversen Jacobsen Jakobsen Jansson Johansen Jonsson Jørgensen Kjær Knudsen Kristensen Kristiansen Laine Lauritsen Lind Lindberg Lindgren Lund Lundgren Lundqvist Madsen Magnusson Mikkelsen Moen Mortensen Mäkinen Nieminen Nilsson Nygaard Nyström Olsson Persson Poulsen Rasmussen Sandberg Sandvik Simonsen Solberg Strand Svensson Sørensen Thomsen Vik Wikström",
  ],
  africa: [
    "Abdou Aboubacar Adama Alassane Alhassan Alpha Aristide Bakary Boubacar Cheick Cheikh Chidi Daouda Désiré Didier Drissa Ebenezer Emeka Eric Evans Fodé Francis Habib Hamed Ibrahim Idrissa Isaac Issa Jean-Paul Karim Kelechi Kingsley Lamine Lassana Mamadou Mohamed Modou Nana Obinna Ousseynou Pape Prince Richmond Salif Samba Serge Sékou Solomon Souleymane Stephen Yacouba Yaya",
    "Abubakar Achampong Addo Agyemang Akpan Amoah Ankrah Appiah Asante Assamoah Bah Balde Bangoura Barry Bello Camara Conté Coulibaly Dabo Danso Darko Dembélé Dia Diabaté Diagne Diakité Diarra Diatta Dieng Diop Diouf Doumbia Fall Faye Fofana Gaye Gueye Ibrahim Jallow Kaboré Kanté Keita Kouamé Kouyaté Mbaye Mendy Ndour Nkrumah Nwankwo Obi Ofori Okeke Okoro Olawale Ouattara Ouédraogo Quansah Sagna Sakho Sané Sanogo Sarr Seck Sidibé Sissoko Sylla Tandia Thiam Yeboah Zongo",
  ],
};

const prontas = new Map<string, readonly [string[], string[]]>();

/** Sobrenomes com partícula ("van der Meer", "De Rosa") ficam juntos ao separar a lista. */
function separar(texto: string): string[] {
  const partes = texto.split(" ");
  const saida: string[] = [];
  let aberto = "";
  for (const p of partes) {
    aberto = aberto ? `${aberto} ${p}` : p;
    if (/^(van|de|der|den|De|El)$/.test(p)) continue;
    saida.push(aberto);
    aberto = "";
  }
  return saida;
}

/** Países africanos que o motor põe no grupo francês: aqui levam os nomes da região. */
const DA_AFRICA = new Set(
  "BEN BFA CMR CIV COD CGO GAB GUI MLI NIG SEN TOG CTA CHA GHA NGA GAM SLE LBR".split(" "),
);

export function grupoDaPessoa(nacionalidade: string, grupo: string): string {
  return DA_AFRICA.has(nacionalidade) ? "africa" : grupo;
}

/** Nome de camisa e nome completo inventados, no costume da língua. */
export function nomeInventado(rng: Rng, grupo: string): { nome: string; nomeCompleto: string } {
  const lista = LISTAS[grupo];
  if (!lista) {
    const g = gerarNome(rng, grupo);
    return rng.next() < 0.6 ? { ...g, nome: g.nomeCompleto } : g;
  }
  let pronta = prontas.get(grupo);
  if (!pronta) prontas.set(grupo, (pronta = [separar(lista[0]), separar(lista[1])]));
  const primeiro = rng.pick(pronta[0]);
  const sobrenome = rng.pick(pronta[1]);
  if (grupo === "ko") {
    const nome = `${sobrenome} ${primeiro}`;
    return { nome, nomeCompleto: nome };
  }
  const nomeCompleto = `${primeiro} ${sobrenome}`;
  const s = rng.next();
  if (grupo === "pt-br") {
    return { nome: s < 0.35 ? primeiro : s < 0.5 ? sobrenome : nomeCompleto, nomeCompleto };
  }
  return { nome: s < 0.75 ? nomeCompleto : sobrenome, nomeCompleto };
}
