const ROLES = {

  // --- LOS HOMBRES LOBO ---

  werewolf: {
    name: "Hombre Lobo",
    team: "wolves",
    configurable: true,
    wake: { everyNight: true, order: 50 },
    image: "img/werewolf.png",
    description: "Cada noche se despiertan y eligen a una víctima para devorar."
  },

  infect_father: {
    name: "Infecto Padre",
    team: "wolves",
    configurable: true,
    wake: { everyNight: true, order: 51 },
    setup(player) {
      player.hasUsedPower = false;
    },
    image: "img/infect_father.png",
    description: "Una vez por partida puede infectar a la víctima de los lobos para convertirla en uno de ellos."
  },

  big_bad_wolf: {
    name: "Lobo Feroz",
    team: "wolves",
    configurable: true,
    wake: { everyNight: true, order: 52 },
    image: "img/big_bad_wolf.png",
    description: "Mientras ningún lobo haya muerto, puede devorar una segunda víctima cada noche.",
    events: {
      death(player, payload, state) {
        if (ROLES[payload.deadPlayer.role].team === "wolves") {
          player.lostPower = true;
          state.pendingEffects.push("🐺 El Lobo Feroz pierde su poder especial.");
        }
      }
    }
  },

  // --- ALDEANOS ---

  villager: {
    name: "Aldeano",
    team: "village",
    configurable: false,
    image: "img/villager.png",
    description: "No tiene poderes. Solo su intuición y capacidad de deducción."
  },

  cupid: {
    name: "Cupido",
    team: "village",
    configurable: true,
    wake: { firstNight: true, order: 10 },
    image: "img/cupid.png",
    description: "La primera noche une a dos jugadores que se enamoran."
  },

  seer: {
    name: "Vidente",
    team: "village",
    configurable: true,
    wake: { everyNight: true, order: 20 },
    image: "img/seer.png",
    description: "Cada noche puede descubrir el rol de un jugador."
  },

  fox: {
    name: "Zorro",
    team: "village",
    configurable: true,
    wake: { everyNight: true, order: 25 },
    setup(player) {
      player.hasPower = true;
    },
    image: "img/fox.png",
    description: "Puede comprobar si entre un jugador y sus vecinos hay un lobo."
  },

  sisters: {
    name: "Hermanas",
    team: "village",
    configurable: true,
    wake: { firstNight: true, order: 30 },
    image: "img/sisters.png",
    description: "Las hermanas se reconocen la primera noche.",
    setup(player, state) {
      state.pendingEffects.push("👭 Las Hermanas se reconocen en silencio.");
    }
  },

  little_girl: {
    name: "Niña Pequeña",
    team: "village",
    configurable: true,
    wake: { everyNight: true, order: 40 },
    image: "img/little_girl.png",
    description: "Puede intentar espiar a los lobos durante la noche."
  },

  rusty_knight: {
    name: "Caballero de la Espada Oxidada",
    team: "village",
    configurable: true,
    image: "img/rusty_knight.png",
    description: "Si es devorado por los lobos, uno de ellos morirá al día siguiente.",
    events: {
      death(player, payload, state) {
        if (payload.cause === "Ataque de los Hombres Lobo") {
          state.pendingEffects.push("🗡️ La espada oxidada infecta a un lobo.");
        }
      }
    }
  },

  elder: {
    name: "Anciano",
    team: "village",
    configurable: true,
    setup(player) {
      player.lives = 2;
    },
    image: "img/elder.png",
    description: "Sobrevive al primer ataque de los lobos. Si los aldeanos lo matan, todos perderán sus poderes."
  },

  witch: {
    name: "Bruja",
    team: "village",
    configurable: true,
    wake: { everyNight: true, order: 70 },
    setup(player) {
      player.hasHeal = true;
      player.hasPoison = true;
    },
    image: "img/witch.png",
    description: "Tiene una poción de vida y una de muerte."
  },

  bear_tamer: {
    name: "Domador de Osos",
    team: "village",
    configurable: true,
    image: "img/bear_tamer.png",
    description: "Si un lobo está sentado junto a él, su oso gruñe al amanecer.",
    setup(player, state) {
      state.pendingEffects.push("Si un lobo se sienta junto al Domador, el narrador gruñe. Si el Domador de Osos está infectado, el narrador gruñirá todos los turnos hasta que el Domador de Osos quede eliminado.");
    }
  },

  hunter: {
    name: "Cazador",
    team: "village",
    configurable: true,
    image: "img/hunter.png",
    description: "Cuando muere puede disparar a otro jugador. Muere matando."
  },

  // --- AMBIGUOS ---

  wild_child: {
    name: "Niño Salvaje",
    team: "village",
    configurable: true,
    wake: { firstNight: true, order: 15 },
    setup(player) {
      player.modelId = null;
    },
    image: "img/wild_child.png",
    description: "Elige un mentor. Si muere, el Niño Salvaje se convierte en Hombre Lobo."
  },

  dog_wolf: {
    name: "Perro Lobo",
    team: "village",
    configurable: true,
    wake: { firstNight: true, order: 18 },
    image: "img/dog_wolf.png",
    description: "La primera noche decide si será aldeano o lobo. ¡Esta elección es irrevocable!"
  },

  // --- SOLITARIOS ---

  white_wolf: {
    name: "Hombre Lobo Albino",
    team: "solo",
    configurable: true,
    wake: { everyNight: true, order: 53 },
    image: "img/white_wolf.png",
    description: "Cada noche se despierta y devora a su víctima junto a los demás Hombres Lobo. Pero una de cada dos noches, el narrador lo despierta de nuevo a él solo y puede eliminar a un Hombre Lobo. El objetivo de este personaje es convertirse en el único superviviente de la aldea. Solo así puede ganar la partida."
  },

  piper: {
    name: "Flautista",
    team: "solo",
    configurable: true,
    wake: { everyNight: true, order: 90 },
    image: "img/piper.png",
    description: "Cada noche encanta a dos jugadores. Si todos están encantados gana. Si resulta infectado por el Infecto Padre de todos los Lobos, se convierte en Hombre Lobo Común. Abandona su objetivo inicial y pasa a colaborar con los Hombres Lobo para su victoria común. Atención: el Flautista no puede auto-hechizarse."
  },

  angel: {
    name: "Ángel",
    team: "solo",
    configurable: true,
    image: "img/angel.png",
    description: "Gana si consigue que lo ejecuten el primer día. Si no lo consigue, se convierte en Aldeano Común para el resto de la partida."
  }

};