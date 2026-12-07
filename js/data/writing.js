// Propostas de produção escrita no formato dos exames.
DATA.writing = [
 {exam:"DELF A1",lvl:"A1",min:40,max:60,time:15,title:"Message à un ami",task:"Vous êtes en vacances. Vous écrivez un message à un ami français. Vous lui dites où vous êtes, avec qui, ce que vous faites et le temps qu'il fait."},
 {exam:"DELF A1",lvl:"A1",min:40,max:60,time:15,title:"Se présenter",task:"Vous vous inscrivez sur un site d'échange linguistique. Présentez-vous : nom, âge, nationalité, ville, profession, goûts et loisirs."},
 {exam:"DELF A2",lvl:"A2",min:60,max:80,time:20,title:"Raconter un week-end",task:"Vous avez passé un week-end dans une ville que vous ne connaissiez pas. Vous écrivez à un ami pour lui raconter : ce que vous avez visité, ce que vous avez mangé, vos impressions."},
 {exam:"DELF A2",lvl:"A2",min:60,max:80,time:20,title:"Répondre à une invitation",task:"Un collègue vous invite à son mariage mais vous ne pouvez pas y aller. Vous lui répondez : vous le remerciez, vous vous excusez, vous expliquez pourquoi et vous proposez une autre rencontre."},
 {exam:"DELF B1",lvl:"B1",min:160,max:200,time:45,title:"Forum : réseaux sociaux",task:"Sur un forum, on demande : « Les réseaux sociaux nous rapprochent-ils vraiment des autres ? » Vous donnez votre opinion de manière argumentée, avec des exemples tirés de votre expérience."},
 {exam:"DELF B1",lvl:"B1",min:160,max:200,time:45,title:"Lettre au maire",task:"Votre ville veut transformer un parc en parking. Vous écrivez au maire pour exprimer votre désaccord, expliquer les conséquences de ce projet et proposer une autre solution."},
 {exam:"DELF B2",lvl:"B2",min:250,max:300,time:60,title:"Lettre formelle : télétravail",task:"Votre entreprise envisage de supprimer le télétravail. En tant que représentant du personnel, vous écrivez au directeur une lettre formelle argumentée pour défendre le maintien d'un modèle hybride."},
 {exam:"DELF B2",lvl:"B2",min:250,max:300,time:60,title:"Article : le tourisme de masse",task:"Pour un magazine en ligne, vous rédigez un article sur le tourisme de masse : ses effets sur les villes et les habitants, et les solutions possibles. Vous prenez position."},
 {exam:"DALF C1",lvl:"C1",min:250,max:300,time:90,title:"Essai argumenté",task:"« L'intelligence artificielle rendra-t-elle l'école obsolète ? » Dans un essai structuré (introduction, développement en deux ou trois parties, conclusion), vous exposez une réflexion nuancée et argumentée."},
 {exam:"DALF C1",lvl:"C1",min:220,max:240,time:60,title:"Synthèse (entraînement)",task:"Relisez les textes C1 « L'attention, ressource rare » et « Le travail à l'épreuve de l'IA » (section Leitura). Rédigez une synthèse objective de ces documents : dégagez une problématique commune, organisez les idées par thèmes, sans donner votre avis ni citer de phrases entières."},
 {exam:"DALF C2",lvl:"C2",min:500,max:700,time:120,title:"Texte argumentatif",task:"Un think tank vous demande une contribution sur le thème : « La lenteur, un luxe ou une nécessité ? ». Rédigez un texte argumentatif structuré, à partir de votre réflexion et de votre culture personnelle."},
 {exam:"TCF",lvl:"A2",min:60,max:120,time:15,title:"Tâche 1 : message",task:"Vous venez de déménager. Vous écrivez un message à vos nouveaux voisins pour vous présenter et les inviter à prendre un verre chez vous samedi. Précisez l'heure et ce qu'ils doivent apporter."},
 {exam:"TCF",lvl:"B1",min:120,max:150,time:20,title:"Tâche 2 : récit / article",task:"Vous écrivez un article pour le blog de votre école de langue : racontez une expérience qui vous a marqué pendant un voyage et expliquez ce que vous en avez retenu."},
 {exam:"TCF",lvl:"B2",min:120,max:180,time:25,title:"Tâche 3 : comparer deux points de vue",task:"Document 1 : « La voiture en ville doit être interdite : elle pollue et occupe l'espace public. » Document 2 : « Interdire la voiture pénalise les personnes âgées et ceux qui vivent loin des transports. » Présentez les deux opinions (40–60 mots), puis donnez votre point de vue argumenté (80–120 mots)."},
 {exam:"TEF Canada",lvl:"B1",min:80,max:120,time:25,title:"Section A : suite d'un article",task:"Début d'un fait divers : « Hier matin, un chien a été retrouvé seul dans un train entre Montréal et Québec. Le contrôleur… » Rédigez la suite de cet article (au moins 80 mots), en respectant le style journalistique."},
 {exam:"TEF Canada",lvl:"B2",min:200,max:250,time:35,title:"Section B : point de vue",task:"On lit dans un journal : « Les études universitaires devraient être gratuites pour tous. » Vous écrivez au journal pour donner votre opinion, avec au moins trois arguments illustrés d'exemples (au moins 200 mots)."},
];

// Conectores por função, para a produção escrita
DATA.connectors = {
 "Introduzir":["tout d'abord","d'abord","premièrement","pour commencer","en premier lieu"],
 "Adicionar":["de plus","en outre","par ailleurs","également","d'ailleurs","non seulement"],
 "Opor/conceder":["cependant","pourtant","néanmoins","toutefois","en revanche","certes","alors que","bien que","malgré"],
 "Causa":["parce que","car","puisque","étant donné que","grâce à","à cause de","en raison de"],
 "Consequência":["donc","c'est pourquoi","par conséquent","ainsi","de ce fait","si bien que"],
 "Exemplo":["par exemple","notamment","tel que","ainsi","comme"],
 "Opinião":["à mon avis","selon moi","je pense que","il me semble que","je suis convaincu","pour ma part"],
 "Concluir":["enfin","en conclusion","pour conclure","en somme","bref","finalement"],
};
DATA.formules = {
 "Carta formal – abertura":["Madame, Monsieur,","Je me permets de vous écrire afin de…","Suite à votre courrier du…"],
 "Carta formal – fecho":["Dans l'attente de votre réponse, je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.","Veuillez agréer, Madame, Monsieur, mes salutations distinguées."],
 "Mensagem amigável":["Salut !","Coucou,","Je t'écris pour…","Bisous","À bientôt !","Je t'embrasse"],
};
