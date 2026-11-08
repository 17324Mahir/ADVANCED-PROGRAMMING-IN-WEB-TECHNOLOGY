# Postman tests for Lab Task 04

1. Configure PostgreSQL and start the API as explained in the project README.
2. Import `Lab_Task_04.postman_collection.json` into Postman.
3. Change the collection variable `baseUrl` if the API is not running at `http://localhost:3000`.
4. Run the **whole collection in order** in Collection Runner. No authorization is required.

The collection includes all **23 testing scenarios** from the assignment: four creates; list, detail, missing record, category, and search reads; PATCH and PUT success and validation; both active toggles; deletion and repeated deletion; and all four create-validation cases. Each scenario checks both status and response behavior.

A pre-request script on the first create reads the current list and records its count. The create tests capture generated IDs (`iphoneId`, `tvId`, `shoesId`, `notebookId`), so the tests work even when IDs do not start at 1. The missing-record check uses 999 when available and selects another absent ID if 999 already exists. List assertions account for existing rows. Search and category assertions check the newly created IDs and the filter applied to every returned row.

The collection deletes only the Notebook it creates. It leaves its three other products in the database for pgAdmin 4 inspection. Each complete run creates another three retained rows. Existing rows are never deleted by this collection. With an initially empty database, the list counts are exactly 4 before deletion and 3 afterward, as shown in the PDF.

In pgAdmin 4, refresh the database tree, then expand **Schemas → public → Tables → products**. Right-click the table and choose **View/Edit Data → All Rows** to inspect persisted products and their timestamps.

To run the same Postman collection from a terminal using Newman:

```sh
npx newman run postman/Lab_Task_04.postman_collection.json
```

For another API port:

```sh
npx newman run postman/Lab_Task_04.postman_collection.json --env-var baseUrl=http://localhost:3104
```

Run the complete collection before sending individual requests that reference captured IDs. A validation response uses HTTP 400; a missing or already deleted product uses HTTP 404.
