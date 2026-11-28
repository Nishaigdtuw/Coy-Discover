import type { DatabaseSync } from "node:sqlite";

export const DEMO_USER_ID = 1;
const people = [
  [
    "Mira Rao",
    24,
    "Bengaluru",
    "Weekdays are for coffee walks. On Sundays I make lopsided bowls and call them mugs.",
    "Pottery|Indie music|Coffee walks|Film photography",
  ],
  [
    "Arjun Mehta",
    27,
    "Mumbai",
    "Usually the one ordering another round of snacks. I get oddly competitive at board games.",
    "Street food|Cooking|Board games",
  ],
  [
    "Leena Das",
    26,
    "Kolkata",
    "Give me a used book with somebody else’s notes in the margins. Especially if it’s a whodunit.",
    "Mysteries|Bookshops|Tea",
  ],
  [
    "Kabir Sethi",
    25,
    "Delhi",
    "Three chilli plants, one basil, and a bike I keep promising to service. Jazz on the radio most evenings.",
    "Gardening|Cycling|Jazz",
  ],
  [
    "Isha Menon",
    23,
    "Kochi",
    "Ferry rides are my favourite part of the commute. I try to sketch the same jetty a little differently each week.",
    "Sketching|Ferries|Watercolor",
  ],
  [
    "Rohan Bhat",
    28,
    "Pune",
    "Early hikes are worth it for the misal afterwards. I’d take a slow doubles game over another long run.",
    "Hiking|Cooking|Badminton",
  ],
  [
    "Tara Kapoor",
    25,
    "Jaipur",
    "By day I repair jewellery. During a film I’m usually the person asking how they built the set.",
    "Jewelry|Cinema|Architecture",
  ],
  [
    "Dev Nair",
    26,
    "Kochi",
    "My first loaf could have propped a door open. The current ones are edible. Ask me about the ferry podcasts.",
    "Baking|Sailing|Podcasts",
  ],
  [
    "Zoya Ali",
    24,
    "Hyderabad",
    "Taking dosa recommendations seriously since moving back to Hyderabad.",
    "Food walks|Design|Swimming",
  ],
  [
    "Nikhil Shah",
    29,
    "Ahmedabad",
    "We’re making a tiny game with friends. If you’d rather play chess, our building has a board downstairs.",
    "Chess|Indie games|Kites",
  ],
  [
    "Anika Sen",
    27,
    "Kolkata",
    "Last birthday gift I made was a map of all the places we’d stopped for chai that year.",
    "Illustration|Walking|Train travel",
  ],
  [
    "Aman Gill",
    25,
    "Chandigarh",
    "Slow cycle rides, fast songs. Still buy a postcard on every trip, even if I send it once I’m home.",
    "Postcards|Cycling|Live music",
  ],
  [
    "Priya Iyer",
    26,
    "Chennai",
    "Found a camera at a flea market and taught myself to repair it. Now I’m disproportionately excited about cloudy days.",
    "Analog cameras|Beaches|Orchids",
  ],
  [
    "Neel Verma",
    28,
    "Delhi",
    "Sunday plans usually involve cricket on the radio and something from my grandmother’s recipe notebook.",
    "Family recipes|Cricket|Documentaries",
  ],
  [
    "Sana Mir",
    23,
    "Srinagar",
    "Will take the scenic route if there’s a stationery shop. Trying to get my handwriting past the doodle stage.",
    "Calligraphy|Travel|Morning walks",
  ],
  [
    "Ravi Kulkarni",
    30,
    "Pune",
    "Bass player. Bad at quiz questions about bass players. Surprisingly good at packing for a muddy run.",
    "Bass guitar|Quizzes|Trail running",
  ],
  [
    "Naina Joshi",
    24,
    "Dehradun",
    "Ask me for a short book recommendation. I’ll overthink it, then hand you the one I read in two sittings.",
    "Libraries|Treks|Tea gardens",
  ],
  [
    "Adil Khan",
    27,
    "Lucknow",
    "Old records before breakfast when the house is quiet. Later I’m probably out looking for kebabs.",
    "Vinyl|History|Kebabs",
  ],
  [
    "Kavya Rao",
    25,
    "Mysuru",
    "I bring home flowers from the market and flatten a few under my heaviest books. They turn up months later.",
    "Botany|Crafts|Classical music",
  ],
  [
    "Sahil Bose",
    28,
    "Bengaluru",
    "Tried improv on a dare and kept going. At home it’s football and dinner from whatever fits in one pan.",
    "Improv|Home cooking|Football",
  ],
  [
    "Meera Arora",
    29,
    "Amritsar",
    "Home-made ice cream is still a work in progress. Happy to spend an afternoon in a small museum.",
    "Desserts|Museums|Poetry",
  ],
  [
    "Vikram Jain",
    27,
    "Indore",
    "Five minutes on stage feels much longer than five minutes at the night market. Table tennis is somewhere in between.",
    "Stand-up|Night markets|Table tennis",
  ],
  [
    "Rhea Fernandes",
    26,
    "Panaji",
    "Old windows, sea air and a good ghost story. I take a kayak out when the water’s calm.",
    "Painting|Local history|Kayaking",
  ],
  [
    "Dhruv Sood",
    24,
    "Shimla",
    "I take a thermos even on short walks. Knitting and a thriller if the rain wins.",
    "Hill walks|Knitting|Thrillers",
  ],
  [
    "Ayesha Sheikh",
    26,
    "Mumbai",
    "I learned to sew because my favourite jacket ripped. Now the sleeve repair gets more compliments than the jacket.",
    "Sewing|Costume design|Dance",
  ],
  [
    "Karan Thomas",
    30,
    "Bengaluru",
    "Spent three weekends finding a bike part. The bike is finally moving, very slowly, from café to café.",
    "Bike repair|Sci-fi|Cafes",
  ],
  [
    "Diya Nanda",
    23,
    "Delhi",
    "I carry a folding chair to concerts and almost never sit in it.",
    "Concerts|Dance|Community radio",
  ],
  [
    "Samar Desai",
    29,
    "Surat",
    "Friday dinner is a standing thing with friends. I keep making miniature chairs while waiting for the rice.",
    "Woodworking|Dinner parties|Animation",
  ],
  [
    "Avni Patil",
    25,
    "Nagpur",
    "Good at spotting birds, less good at remembering which ones. I go climbing when it gets too hot outside.",
    "Birding|Bouldering|Watercolor",
  ],
  [
    "Yash Malhotra",
    28,
    "Jaipur",
    "My kind of holiday has good buses and a museum with somewhere to sit in the courtyard.",
    "Urban design|Museums|Football",
  ],
] as const;

export function seed(db: DatabaseSync) {
  const add =
    db.prepare(`INSERT INTO profiles (id,name,age,photo_url,bio,city,interests) VALUES (?,?,?,?,?,?,?)
    ON CONFLICT(id) DO NOTHING`);
  add.run(
    DEMO_USER_ID,
    "Ari Sharma",
    25,
    "/profiles/demo.webp",
    "Usually reading on the bus or looking for a place to get coffee.",
    "Bengaluru",
    '["Reading","Coffee","Music"]',
  );
  people.forEach(([name, age, city, bio, interests], index) => {
    const id = index + 2;
    add.run(
      id,
      name,
      age,
      `/profiles/${id}.webp`,
      bio,
      city,
      JSON.stringify(interests.split("|")),
    );
  });

  const addLike = db.prepare(
    "INSERT INTO swipes (from_user_id,to_user_id,action) VALUES (?,?,'like') ON CONFLICT(from_user_id,to_user_id) DO NOTHING",
  );
  for (const id of [2, 5, 9, 12, 16, 21, 25, 30]) addLike.run(id, DEMO_USER_ID);
}
