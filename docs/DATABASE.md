# Database schema

PostgreSQL. The tables are created by [`server/src/db/schema.sql`](../server/src/db/schema.sql)
(`npm run db:migrate`) and filled with starting data by `npm run db:seed`.

> Use this as the source for your own ER diagram (e.g. draw.io or dbdiagram.io). GitHub also
> renders the Mermaid diagram below.

```mermaid
erDiagram
    USERS ||--o{ ORDERS : places
    ORDERS ||--|{ ORDER_ITEMS : contains
    PIZZAS ||--o{ ORDER_ITEMS : "appears in"
    CATEGORIES ||--o{ PIZZAS : groups
    PIZZAS ||--|{ PIZZA_SIZES : "offered in"
    PIZZAS ||--|{ PIZZA_DOUGH_TYPES : "offered with"

    USERS {
        int id PK
        text email UK "lower case"
        text password_hash "bcrypt, never sent to clients"
        text name
        text role "customer | admin"
        timestamptz created_at
    }
    CATEGORIES {
        int id PK
        text name UK
    }
    PIZZAS {
        int id PK
        text title
        int price "UZS, > 0"
        text image_url
        int rating "0-10"
        int category_id FK
        timestamptz created_at
    }
    PIZZA_SIZES {
        int pizza_id PK, FK
        smallint size_cm PK
    }
    PIZZA_DOUGH_TYPES {
        int pizza_id PK, FK
        smallint dough_type PK "0 thin, 1 traditional"
    }
    ORDERS {
        int id PK
        int user_id FK
        text status "pending | preparing | delivering | completed | cancelled"
        int total_price
        text delivery_address
        text phone
        timestamptz created_at
    }
    ORDER_ITEMS {
        int id PK
        int order_id FK
        int pizza_id FK
        smallint size_cm
        smallint dough_type
        int quantity "1-50"
        int unit_price "price when ordered"
    }
```

## Relationships and delete rules

| Relationship | Type | On delete |
|---|---|---|
| categories → pizzas | 1 : many | `RESTRICT` – a category in use cannot be deleted |
| pizzas → pizza_sizes, pizza_dough_types | 1 : many | `CASCADE` – options go with the pizza |
| users → orders | 1 : many | `CASCADE` |
| orders → order_items | 1 : many | `CASCADE` |
| pizzas → order_items | 1 : many | `RESTRICT` – an ordered pizza stays for order history |

## Normalisation notes

* Sizes and dough types are separate tables (composite primary keys), not array columns, so every
  column holds a single value (1NF).
* `order_items.unit_price` copies the price at order time on purpose: it is a historical fact,
  not duplicated data, so a later price change does not rewrite old orders.
* `CHECK` constraints enforce valid roles, statuses, ratings, prices and quantities in the database
  itself, in addition to the API's validation.
* Indexes on every foreign key (`pizzas.category_id`, `orders.user_id`, `order_items.order_id`,
  `order_items.pizza_id`) keep the joins fast.

## CRUD map

| Table | Create | Read | Update | Delete |
|---|---|---|---|---|
| users | Sign up | Profile, login | Change name | (cascade only) |
| pizzas (+ sizes, dough) | Admin → Add pizza | Menu, admin list | Admin → Edit | Admin → Delete |
| orders (+ items) | Checkout | My orders, admin orders | Admin → status | Cancel / admin delete |
| categories | Seed | Menu filters | – | – |

Every query uses parameters (`$1`, `$2`, …) so user input is never part of the SQL text. The only
dynamic SQL piece, the sort column, is chosen from a fixed list in `server/src/routes/pizzas.js`.
