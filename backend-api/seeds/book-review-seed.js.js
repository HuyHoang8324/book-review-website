const { faker } = require("@faker-js/faker");

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.seed = async function (knex) {
  // Clear existing entries in reverse order to avoid foreign key constraints
  await knex("report").del();
  await knex("rating").del();
  await knex("booklist_book").del();
  await knex("booklist").del();
  await knex("book_category").del();
  await knex("book").del();
  await knex("category").del();
  await knex("users").del();

  // Generate Categories
  const categories = [];
  const categoryNames = [
    "Fiction",
    "Non-Fiction",
    "Mystery",
    "Romance",
    "Science Fiction",
    "Fantasy",
    "Biography",
    "History",
    "Self-Help",
    "Business",
    "Technology",
    "Health",
    "Cooking",
    "Travel",
    "Art",
  ];

  for (let i = 0; i < categoryNames.length; i++) {
    categories.push({
      cid: i + 1,
      cname: categoryNames[i],
    });
  }

  await knex("category").insert(categories);

  // Generate Users (including admin)
  const users = [];

  // Create admin user (matches your auth middleware)
  users.push({
    uid: 1,
    username: "admin",
    password: "$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi", // password
    address: faker.location.streetAddress().slice(0, 15),
    phone: faker.phone.number().slice(0, 15),
    bio: "System Administrator",
    role: "admin",
  });

  // Create regular users
  for (let i = 2; i <= 50; i++) {
    users.push({
      uid: i,
      username: faker.internet.username().slice(0, 15),
      password: "$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi",
      address: faker.location.streetAddress().slice(0, 15),
      phone: faker.phone.number().slice(0, 15),
      bio: faker.lorem.sentence(),
      role: "user",
    });
  }

  await knex("users").insert(users);

  // Generate Books
  const books = [];
  for (let i = 1; i <= 100; i++) {
    books.push({
      bid: i,
      bname: faker.book.title(),
      bauthor: faker.book.author(),
      bdescription: faker.lorem.paragraphs(2),
      brating: parseFloat((Math.random() * 4 + 1).toFixed(1)), // Random rating between 1-5
    });
  }

  await knex("book").insert(books);

  // Generate Book-Category relationships
  const bookCategories = [];
  for (let bookId = 1; bookId <= 100; bookId++) {
    // Each book can have 1-3 categories
    const numCategories = Math.floor(Math.random() * 3) + 1;
    const selectedCategories = faker.helpers.arrayElements(
      categories,
      numCategories
    );

    for (const category of selectedCategories) {
      bookCategories.push({
        bid: bookId,
        cid: category.cid,
      });
    }
  }

  await knex("book_category").insert(bookCategories);

  // Generate Booklists
  const booklists = [];
  for (let i = 1; i <= 30; i++) {
    booklists.push({
      blid: i,
      uid: Math.floor(Math.random() * 49) + 2, // Random user (excluding admin)
      blname: faker.helpers.arrayElement([
        "My Favorites",
        "To Read",
        "Currently Reading",
        "Completed",
        "Wishlist",
        "Recommendations",
        "Summer Reading",
        "Book Club Picks",
        "Mystery Collection",
        "Fantasy Adventures",
      ]),
    });
  }

  await knex("booklist").insert(booklists);

  // Generate Booklist-Book relationships
  const booklistBooks = [];
  for (let i = 1; i <= 30; i++) {
    // Each booklist has 3-8 books
    const numBooks = Math.floor(Math.random() * 6) + 3;
    const selectedBooks = faker.helpers.arrayElements(books, numBooks);

    for (const book of selectedBooks) {
      booklistBooks.push({
        blid: i,
        bid: book.bid,
      });
    }
  }

  await knex("booklist_book").insert(booklistBooks);

  // Generate Ratings (using composite primary key uid, bid)
  const ratings = [];
  const userBookPairs = new Set(); // To ensure unique uid, bid combinations

  for (let i = 0; i < 200; i++) {
    let uid, bid;
    let pairKey;

    // Generate unique uid, bid combination
    do {
      uid = Math.floor(Math.random() * 49) + 2; // Random user (excluding admin)
      bid = Math.floor(Math.random() * 100) + 1; // Random book
      pairKey = `${uid}-${bid}`;
    } while (userBookPairs.has(pairKey));

    userBookPairs.add(pairKey);

    ratings.push({
      uid: uid,
      bid: bid,
      rpoint: Math.floor(Math.random() * 5) + 1, // Rating 1-5
      rcontent: faker.lorem.sentences(2),
    });
  }

  await knex("rating").insert(ratings);

  // Generate Reports
  const reports = [];
  for (let i = 1; i <= 60; i++) {
    reports.push({
      rid: i,
      uid: Math.floor(Math.random() * 49) + 2, // Random user (excluding admin)
      rtype: faker.helpers.arrayElement([
        "user",
        "rating",
        "spam",
        "abuse",
        "other",
        "content"
      ]),
      rcontent: faker.lorem.paragraph(),
      rproof: faker.system.fileName(), // Simulated file path
    });
  }

  await knex("report").insert(reports);


  // FIX ALL SEQUENCES 

  console.log("Fixing database sequences...");

  try {
    await knex.raw(
      "SELECT setval('users_uid_seq', (SELECT COALESCE(MAX(uid), 0) FROM users))"
    );
    console.log("Users sequence fixed");
  } catch (error) {
    console.log("Users sequence: " + error.message);
  }

  try {
    await knex.raw(
      "SELECT setval('category_cid_seq', (SELECT COALESCE(MAX(cid), 0) FROM category))"
    );
    console.log("Category sequence fixed");
  } catch (error) {
    console.log("Category sequence: " + error.message);
  }

  try {
    await knex.raw(
      "SELECT setval('book_bid_seq', (SELECT COALESCE(MAX(bid), 0) FROM book))"
    );
    console.log("Book sequence fixed");
  } catch (error) {
    console.log("Book sequence: " + error.message);
  }

  try {
    await knex.raw(
      "SELECT setval('booklist_blid_seq', (SELECT COALESCE(MAX(blid), 0) FROM booklist))"
    );
    console.log("Booklist sequence fixed");
  } catch (error) {
    console.log("Booklist sequence: " + error.message);
  }

  try {
    await knex.raw(
      "SELECT setval('report_rid_seq', (SELECT COALESCE(MAX(rid), 0) FROM report))"
    );
    console.log("Report sequence fixed");
  } catch (error) {
    console.log("Report sequence: " + error.message);
  }

  console.log("Database seeded successfully!");
  console.log("Generated:");
  console.log(`   - ${categories.length} categories`);
  console.log(`   - ${users.length} users (including 1 admin)`);
  console.log(`   - ${books.length} books`);
  console.log(`   - ${bookCategories.length} book-category relationships`);
  console.log(`   - ${booklists.length} booklists`);
  console.log(`   - ${booklistBooks.length} booklist-book relationships`);
  console.log(`   - ${ratings.length} ratings`);
  console.log(`   - ${reports.length} reports`);
  console.log('Admin credentials: username="admin", password="password"');
  console.log('User credentials: any username with password="password"');
  console.log("All sequences are now properly synchronized!");
};