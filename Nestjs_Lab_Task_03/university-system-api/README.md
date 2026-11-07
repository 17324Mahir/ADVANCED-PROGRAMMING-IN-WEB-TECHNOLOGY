# Lab Task 03: Dependency Injection in NestJS

Standalone University System API demonstrating intra-module, inter-module, and circular dependency injection. Labs 01 and 02 remain separate projects.

## Run

Use Node.js 24 or newer (compatible with the scaffold's NestJS 12 tooling).

```sh
npm ci
npm run start:dev
```

The API listens on `http://localhost:3000`. Set `PORT` to use another port.
For production: `npm run build`, then `npm run start:prod`.

## Dependency injection

- **Part A — intra-module:** `CourseController` receives `CourseService` through its constructor. `CourseModule` registers the controller and service.
- **Part B — inter-module:** `CourseModule` exports `CourseService`; `EnrollmentModule` imports `CourseModule`. `EnrollmentService` calls `getCourseById()` before returning the enrollment.
- **Part C — circular:** `EnrollmentService` calls `NotificationService.sendNotification()`. `NotificationService.checkEnrollmentAndNotify()` calls `EnrollmentService.getEnrollments()`. Both service constructors use `@Inject(forwardRef(...))`, and both modules use `forwardRef()` in their imports and export their own service.
- `AppModule` imports all three feature modules. Controllers only delegate; services contain the response logic. Every service is `@Injectable()` and is created by Nest.

The PDF's Step 5 bullet says to export NotificationService from EnrollmentModule, but its code example correctly exports **EnrollmentService**. This project follows that example: each module exports the service it provides.

As required by the lab, list methods return `data: []` and course lookup returns the supplied ID. This is a DI demonstration with mock responses, without persistence, real course-existence validation, or external notification delivery. The notification check returns the enrollment lookup result and a notification confirmation; it does not claim that a student is enrolled.

## Routes

| Method | Route                 | JSON body                                              | Success status |
| ------ | --------------------- | ------------------------------------------------------ | -------------- |
| GET    | `/course`             | —                                                      | 200            |
| GET    | `/course/101`         | —                                                      | 200            |
| POST   | `/course`             | `{ "name": "NestJS", "code": "CS301" }`                | 201            |
| GET    | `/enrollment`         | —                                                      | 200            |
| POST   | `/enrollment`         | `{ "studentName": "John Doe", "courseId": "101" }`     | 201            |
| POST   | `/notification/send`  | `{ "studentName": "John Doe", "message": "Welcome!" }` | 201            |
| POST   | `/notification/check` | `{ "studentName": "John Doe", "courseId": "101" }`     | 201            |

`GET /` retains the scaffold's `Hello World!` response.

Example enrollment response:

```json
{
  "message": "Student enrolled successfully",
  "student": "John Doe",
  "course": { "message": "Course fetched", "id": "101" },
  "notification": {
    "message": "Notification sent successfully",
    "student": "John Doe",
    "notification": "You have successfully enrolled in course 101."
  }
}
```

## Verify

```sh
npm run build
npm run lint
npm test -- --runInBand
npm run test:e2e -- --runInBand
```

Unit tests verify that CourseModule boots independently and that either side of the circular module graph can resolve the services without relying on AppModule. Spies verify calls across both circular dependency directions and to CourseService. End-to-end tests boot the real application and verify all seven required routes, plus the scaffold greeting.

### Postman

1. Start the API.
2. Import `postman/Lab_Task_03.postman_collection.json` into Postman.
3. Set the collection variable `baseUrl` if using another port.
4. Run the collection. Every request checks its HTTP status and complete JSON response (7 requests, 14 assertions).

The same collection can be run with Postman's Newman CLI:

```sh
npx newman run postman/Lab_Task_03.postman_collection.json
```

Nest should start without a circular dependency error. The enrollment response must include both the CourseService result and the notification confirmation. The notification check must return the EnrollmentService lookup result.
