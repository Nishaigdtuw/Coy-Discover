import type { DatabaseSync } from "node:sqlite";

export const DEMO_USER_ID = 1;
const people = [
  [
    "Mira Rao",
    24,
    "Bengaluru",
    "I collect cafe recommendations and make playlists for road trips. Currently learning to throw matching bowls.",
    "Pottery|Indie music|Coffee walks|Film photography",
  ],
  [
    "Arjun Mehta",
    27,
    "Mumbai",
    "I plan trips around food markets and always bring home too many spices.",
    "Street food|Cooking|Board games",
  ],
  [
    "Leena Das",
    26,
    "Kolkata",
    "Weekends are for secondhand bookshops and arguing about detective novels.",
    "Mysteries|Bookshops|Tea",
  ],
  [
    "Kabir Sethi",
    25,
    "Delhi",
    "I am slowly learning how to keep my balcony garden alive.",
    "Gardening|Cycling|Jazz",
  ],
  [
    "Isha Menon",
    23,
    "Kochi",
    "I keep a sketchbook in my bag and draw at ferry stops.",
    "Sketching|Ferries|Watercolor",
  ],
  [
    "Rohan Bhat",
    28,
    "Pune",
    "My idea of a good Sunday is hot misal after an early hike.",
    "Hiking|Cooking|Badminton",
  ],
  [
    "Tara Kapoor",
    25,
    "Jaipur",
    "I make silver jewelry and have a soft spot for elaborate movie sets.",
    "Jewelry|Cinema|Architecture",
  ],
  [
    "Dev Nair",
    26,
    "Kochi",
    "I learned to bake bread because no one delivered sourdough to my neighborhood.",
    "Baking|Sailing|Podcasts",
  ],
  [
    "Zoya Ali",
    24,
    "Hyderabad",
    "I am looking for the best dosa in the city, one breakfast at a time.",
    "Food walks|Design|Swimming",
  ],
  [
    "Nikhil Shah",
    29,
    "Ahmedabad",
    "I game-design with friends and organize a small neighborhood chess night.",
    "Chess|Indie games|Kites",
  ],
  [
    "Anika Sen",
    27,
    "Kolkata",
    "I give friends tiny illustrated maps of places we have been together.",
    "Illustration|Walking|Train travel",
  ],
  [
    "Aman Gill",
    25,
    "Chandigarh",
    "I still send postcards and know every good shortcut through the city.",
    "Postcards|Cycling|Live music",
  ],
  [
    "Priya Iyer",
    26,
    "Chennai",
    "I fix old cameras and take them out as soon as the weather clears.",
    "Analog cameras|Beaches|Orchids",
  ],
  [
    "Neel Verma",
    28,
    "Delhi",
    "I write down recipes from my grandparents and try them on unsuspecting friends.",
    "Family recipes|Cricket|Documentaries",
  ],
  [
    "Sana Mir",
    23,
    "Srinagar",
    "My favorite part of traveling is visiting the local stationery shop.",
    "Calligraphy|Travel|Morning walks",
  ],
  [
    "Ravi Kulkarni",
    30,
    "Pune",
    "I play bass, bring snacks to rehearsal, and rarely get either in the right order.",
    "Bass guitar|Quizzes|Trail running",
  ],
  [
    "Naina Joshi",
    24,
    "Dehradun",
    "I volunteer at a library and can recommend a story for almost any mood.",
    "Libraries|Treks|Tea gardens",
  ],
  [
    "Adil Khan",
    27,
    "Lucknow",
    "I am working through my grandfather’s record collection, one side at a time.",
    "Vinyl|History|Kebabs",
  ],
  [
    "Kavya Rao",
    25,
    "Mysuru",
    "I spend Saturday mornings at the flower market and make pressed-flower bookmarks.",
    "Botany|Crafts|Classical music",
  ],
  [
    "Sahil Bose",
    28,
    "Bengaluru",
    "I am learning improv and like cooking things that take one pan.",
    "Improv|Home cooking|Football",
  ],
  [
    "Meera Arora",
    29,
    "Amritsar",
    "I am trying to make my own ice cream before summer comes around again.",
    "Desserts|Museums|Poetry",
  ],
  [
    "Vikram Jain",
    27,
    "Indore",
    "I go to open mics and spend too long choosing the shortest joke.",
    "Stand-up|Night markets|Table tennis",
  ],
  [
    "Rhea Fernandes",
    26,
    "Panaji",
    "I paint the windows of old houses and collect local ghost stories.",
    "Painting|Local history|Kayaking",
  ],
  [
    "Dhruv Sood",
    24,
    "Shimla",
    "I bring a thermos on every walk, regardless of the weather.",
    "Hill walks|Knitting|Thrillers",
  ],
  [
    "Ayesha Sheikh",
    26,
    "Mumbai",
    "I mend my own clothes and have a running list of films with excellent costumes.",
    "Sewing|Costume design|Dance",
  ],
  [
    "Karan Thomas",
    30,
    "Bengaluru",
    "I am restoring a secondhand bicycle and learning how to slow down.",
    "Bike repair|Sci-fi|Cafes",
  ],
  [
    "Diya Nanda",
    23,
    "Delhi",
    "I take a folding chair to outdoor concerts and always end up dancing anyway.",
    "Concerts|Dance|Community radio",
  ],
  [
    "Samar Desai",
    29,
    "Surat",
    "I make tiny furniture for model homes and cook for the same friends every Friday.",
    "Woodworking|Dinner parties|Animation",
  ],
  [
    "Avni Patil",
    25,
    "Nagpur",
    "I identify birds on my morning walk and forget their names by lunchtime.",
    "Birding|Bouldering|Watercolor",
  ],
  [
    "Yash Malhotra",
    28,
    "Jaipur",
    "My ideal holiday has good public transit and a museum with a courtyard.",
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
    "A fictional discovery visitor.",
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
