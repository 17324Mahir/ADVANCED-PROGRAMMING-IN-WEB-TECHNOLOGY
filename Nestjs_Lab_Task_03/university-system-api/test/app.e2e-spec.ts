import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';

// Use the real modules and providers so startup also verifies circular DI.
describe('University System API (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET / retains the scaffold greeting', async () => {
    await request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('GET /course lists courses', async () => {
    await request(app.getHttpServer())
      .get('/course')
      .expect(200)
      .expect({ message: 'All courses fetched', data: [] });
  });

  it('GET /course/:id passes the route parameter to CourseService', async () => {
    await request(app.getHttpServer())
      .get('/course/101')
      .expect(200)
      .expect({ message: 'Course fetched', id: '101' });
  });

  it('POST /course reads name and code from JSON', async () => {
    await request(app.getHttpServer())
      .post('/course')
      .send({ name: 'NestJS', code: 'CS301' })
      .expect(201)
      .expect({
        message: 'Course created',
        data: { name: 'NestJS', code: 'CS301' },
      });
  });

  it('GET /enrollment lists enrollments', async () => {
    await request(app.getHttpServer())
      .get('/enrollment')
      .expect(200)
      .expect({ message: 'All enrollments fetched', data: [] });
  });

  it('POST /enrollment includes the course and notification confirmation', async () => {
    await request(app.getHttpServer())
      .post('/enrollment')
      .send({ studentName: 'John Doe', courseId: '101' })
      .expect(201)
      .expect({
        message: 'Student enrolled successfully',
        student: 'John Doe',
        course: { message: 'Course fetched', id: '101' },
        notification: {
          message: 'Notification sent successfully',
          student: 'John Doe',
          notification: 'You have successfully enrolled in course 101.',
        },
      });
  });

  it('POST /notification/send returns a notification', async () => {
    await request(app.getHttpServer())
      .post('/notification/send')
      .send({ studentName: 'John Doe', message: 'Welcome!' })
      .expect(201)
      .expect({
        message: 'Notification sent successfully',
        student: 'John Doe',
        notification: 'Welcome!',
      });
  });

  it('POST /notification/check returns the enrollment lookup and notification', async () => {
    await request(app.getHttpServer())
      .post('/notification/check')
      .send({ studentName: 'John Doe', courseId: '101' })
      .expect(201)
      .expect({
        message: 'Enrollment checked and notification sent',
        student: 'John Doe',
        courseId: '101',
        enrollments: { message: 'All enrollments fetched', data: [] },
        notification: {
          message: 'Notification sent successfully',
          student: 'John Doe',
          notification: 'Enrollment status checked for course 101.',
        },
      });
  });
});
