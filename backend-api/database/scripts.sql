-- USERS TABLE
CREATE TABLE users (
    uid SERIAL PRIMARY KEY,
    username VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    address VARCHAR(128),
    phone VARCHAR(15),
    bio TEXT,
    avatar VARCHAR(255),
    role VARCHAR(20) NOT NULL DEFAULT 'user',
    CONSTRAINT chk_user_role CHECK (role IN ('user', 'admin'))
);

-- CATEGORY TABLE
CREATE TABLE category (
    cid SERIAL PRIMARY KEY,
    cname VARCHAR(64) UNIQUE
);

-- BOOK TABLE
CREATE TABLE book (
    bid SERIAL PRIMARY KEY,
    bname VARCHAR(64) NOT NULL,
    bauthor VARCHAR(64) NOT NULL,
    bdescription TEXT NOT NULL,
    brating FLOAT DEFAULT 0.0,
    bcover VARCHAR(255)
);

-- BOOK - CATEGORY (Many-to-Many)
CREATE TABLE book_category (
    bid INT,
    cid INT,
    PRIMARY KEY (bid, cid),
    CONSTRAINT fk_book_category_book FOREIGN KEY (bid) REFERENCES book(bid) ON DELETE CASCADE,
    CONSTRAINT fk_book_category_category FOREIGN KEY (cid) REFERENCES category(cid) ON DELETE CASCADE
);

-- BOOKLIST TABLE
CREATE TABLE booklist (
    blid SERIAL PRIMARY KEY,
    uid INT,
    blname VARCHAR(64) NOT NULL,
    CONSTRAINT fk_booklist_user FOREIGN KEY (uid) REFERENCES users(uid) ON DELETE CASCADE
);

-- BOOKLIST - BOOK (Many-to-Many)
CREATE TABLE booklist_book (
    blid INT,
    bid INT,
    PRIMARY KEY (blid, bid),
    CONSTRAINT fk_blbook_booklist FOREIGN KEY (blid) REFERENCES booklist(blid) ON DELETE CASCADE,
    CONSTRAINT fk_blbook_book FOREIGN KEY (bid) REFERENCES book(bid) ON DELETE CASCADE
);

-- RATING TABLE
CREATE TABLE rating (
    uid INT,
    bid INT,
    rpoint INT CHECK (rpoint BETWEEN 1 AND 5),
    rcontent TEXT,
    PRIMARY KEY (uid, bid),
    CONSTRAINT fk_rating_user FOREIGN KEY (uid) REFERENCES users(uid) ON DELETE CASCADE,
    CONSTRAINT fk_rating_book FOREIGN KEY (bid) REFERENCES book(bid) ON DELETE CASCADE
);

-- REPORT TABLE
CREATE TABLE report (
    rid SERIAL PRIMARY KEY,
    uid INT,
    rtype VARCHAR(32) NOT NULL,
    rcontent TEXT NOT NULL,
    rproof VARCHAR(255),
    CONSTRAINT fk_report_user FOREIGN KEY (uid) REFERENCES users(uid) ON DELETE CASCADE
);