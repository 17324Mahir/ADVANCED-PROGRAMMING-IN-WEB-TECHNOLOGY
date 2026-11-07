import { Test } from '@nestjs/testing';
import { CourseModule } from './course/course.module';
import { CourseService } from './course/course.service';
import { EnrollmentModule } from './enrollment/enrollment.module';
import { EnrollmentService } from './enrollment/enrollment.service';
import { NotificationModule } from './notification/notification.module';
import { NotificationService } from './notification/notification.service';

describe('Module dependency injection', () => {
  it('resolves CourseModule independently', async () => {
    const module = await Test.createTestingModule({
      imports: [CourseModule],
    }).compile();
    expect(module.get(CourseService)).toBeInstanceOf(CourseService);
    await module.close();
  });

  it.each([EnrollmentModule, NotificationModule])(
    'resolves the circular graph starting from %p without AppModule',
    async (rootModule) => {
      const module = await Test.createTestingModule({
        imports: [rootModule],
      }).compile();
      const course = module.get(CourseService);
      const enrollment = module.get(EnrollmentService);
      const notification = module.get(NotificationService);
      const courseLookup = jest.spyOn(course, 'getCourseById');
      const send = jest.spyOn(notification, 'sendNotification');
      const enrollmentLookup = jest.spyOn(enrollment, 'getEnrollments');

      enrollment.enrollStudent('Ada Lovelace', 'CS402');
      expect(courseLookup).toHaveBeenCalledWith('CS402');
      expect(send).toHaveBeenCalledWith(
        'Ada Lovelace',
        expect.stringContaining('CS402'),
      );

      notification.checkEnrollmentAndNotify('Ada Lovelace', 'CS402');
      expect(enrollmentLookup).toHaveBeenCalledTimes(1);
      await module.close();
    },
  );
});
