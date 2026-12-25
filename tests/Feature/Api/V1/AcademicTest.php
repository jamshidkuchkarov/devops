<?php

namespace Tests\Feature\Api\V1;

use App\Models\Turon\SchoolClass;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use LogicException;
use Tests\TestCase;

class AcademicTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Ids of the rows every test starts from.
     *
     * @var array<string, int>
     */
    private array $ids = [];

    protected function setUp(): void
    {
        parent::setUp();

        Carbon::setTestNow('2026-12-23 10:00:00');
        $this->createTuronSchema();
        $this->seedTuron();
    }

    public function test_academic_data_requires_an_administrator(): void
    {
        $this->getJson('/api/v1/academic/branches')->assertUnauthorized();

        $this->withToken(User::factory()->create()->createToken('web')->plainTextToken);

        $this->getJson('/api/v1/academic/branches')->assertForbidden();
        $this->getJson("/api/v1/academic/classes/{$this->ids['class']}/students")->assertForbidden();
        $this->getJson('/api/v1/academic/classes/999999/students')->assertForbidden();
    }

    public function test_academic_data_is_unavailable_without_a_turon_database(): void
    {
        config(['database.connections.turon.database' => '']);
        $this->actingAsAdmin();

        $this->getJson('/api/v1/academic/branches')->assertServiceUnavailable();
        $this->getJson("/api/v1/academic/classes/{$this->ids['class']}/students")->assertServiceUnavailable();
    }

    public function test_branches_list_schools_with_their_current_students(): void
    {
        $this->actingAsAdmin();

        $this->getJson('/api/v1/academic/branches')
            ->assertOk()
            ->assertExactJson(['data' => [
                ['id' => $this->ids['branch'], 'name' => 'Furqat', 'type' => 'school', 'students_count' => 2],
            ]]);
    }

    public function test_classes_of_a_branch_with_teacher_and_student_count(): void
    {
        $this->actingAsAdmin();

        $this->getJson("/api/v1/academic/classes?branch_id={$this->ids['branch']}")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', '5-A')
            ->assertJsonPath('data.0.students_count', 2)
            ->assertJsonPath('data.0.homeroom_teacher', 'Karimova Dilnoza');

        $this->getJson('/api/v1/academic/classes')->assertUnprocessable()->assertJsonValidationErrors(['branch_id']);
    }

    public function test_class_details(): void
    {
        $this->actingAsAdmin();

        $this->getJson("/api/v1/academic/classes/{$this->ids['class']}")
            ->assertOk()
            ->assertJsonPath('data.branch.name', 'Furqat')
            ->assertJsonPath('data.students_count', 2);

        $this->getJson('/api/v1/academic/classes/999999')->assertNotFound();
    }

    public function test_class_students_are_current_ones_in_alphabetical_order_without_private_details(): void
    {
        $this->actingAsAdmin();

        $response = $this->getJson("/api/v1/academic/classes/{$this->ids['class']}/students")
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.full_name', 'Aliyev Bobur Akmalovich')
            ->assertJsonPath('data.1.full_name', 'Valiyeva Zarina');

        $this->assertSame(['id', 'full_name', 'student_code', 'gender', 'date_of_birth'], array_keys($response->json('data.0')));
    }

    public function test_class_schedule_for_a_week_includes_pooled_lessons_only_for_this_class(): void
    {
        $this->actingAsAdmin();

        $response = $this->getJson("/api/v1/academic/classes/{$this->ids['class']}/schedule?week=2026-12-23")
            ->assertOk()
            ->assertJsonPath('data.week_start', '2026-12-21')
            ->assertJsonCount(6, 'data.days')
            ->assertJsonCount(2, 'data.periods')
            ->assertJsonPath('data.periods.0.start_time', '08:30');

        $lessons = collect($response->json('data.lessons'));

        $this->assertSame(['Matematika', 'Ingliz tili'], $lessons->pluck('subject')->all());
        $this->assertSame([1, 2], $lessons->pluck('day_of_week')->all());
        $this->assertSame('Karimova Dilnoza', $lessons[0]['teacher']);
        $this->assertSame('Tursunov Jasur', $lessons[1]['teacher']);
        $this->assertTrue($lessons[1]['is_substitute']);
        $this->assertSame('B guruh', $lessons[1]['group']);

        $this->getJson("/api/v1/academic/classes/{$this->ids['class']}/schedule?week=2027-02-01")
            ->assertOk()
            ->assertJsonCount(0, 'data.lessons');

        $this->getJson("/api/v1/academic/classes/{$this->ids['class']}/schedule?week=yesterday")
            ->assertUnprocessable();
    }

    public function test_class_attendance_for_a_day(): void
    {
        $this->actingAsAdmin();

        $this->getJson("/api/v1/academic/classes/{$this->ids['class']}/attendance?date=2026-12-22")
            ->assertOk()
            ->assertJsonPath('data.date', '2026-12-22')
            ->assertJsonPath('data.summary', ['present' => 1, 'absent' => 0, 'late' => 0, 'excused' => 0, 'not_marked' => 1])
            ->assertJsonPath('data.students.0.attendance', null)
            ->assertJsonPath('data.students.1.attendance.status', 'present');

        $this->getJson("/api/v1/academic/classes/{$this->ids['class']}/attendance")
            ->assertOk()
            ->assertJsonPath('data.date', '2026-12-23')
            ->assertJsonPath('data.summary.absent', 1)
            ->assertJsonPath('data.summary.not_marked', 1);
    }

    public function test_turon_models_refuse_to_write(): void
    {
        $this->expectException(LogicException::class);

        $schoolClass = SchoolClass::findOrFail($this->ids['class']);
        $schoolClass->name = 'Changed';
        $schoolClass->save();
    }

    private function actingAsAdmin(): void
    {
        $this->withToken(User::factory()->admin()->create()->createToken('web')->plainTextToken);
    }

    /**
     * The columns of Turon v2's tables that this application reads.
     */
    private function createTuronSchema(): void
    {
        $schema = Schema::connection('turon');

        $schema->create('branches', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('branch_type')->nullable();
            $table->boolean('is_head_office')->default(false);
            $table->timestamps();
        });
        $schema->create('academic_years', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->date('start_date');
            $table->date('end_date');
            $table->string('status');
            $table->timestamps();
        });
        $schema->create('teachers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id');
            $table->string('first_name');
            $table->string('last_name');
            $table->timestamps();
        });
        $schema->create('classes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id');
            $table->foreignId('homeroom_teacher_id')->nullable();
            $table->string('name');
            $table->integer('level')->nullable();
            $table->string('language')->nullable();
            $table->smallInteger('capacity')->nullable();
            $table->string('status');
            $table->timestamps();
        });
        $schema->create('students', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id');
            $table->string('student_code')->nullable();
            $table->string('first_name');
            $table->string('last_name');
            $table->string('middle_name')->nullable();
            $table->date('date_of_birth')->nullable();
            $table->string('gender')->nullable();
            $table->string('passport_number')->nullable();
            $table->string('status');
            $table->timestamps();
        });
        $schema->create('student_enrollments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id');
            $table->foreignId('academic_year_id');
            $table->foreignId('branch_id');
            $table->foreignId('class_id');
            $table->string('status');
            $table->timestamps();
        });
        $schema->create('subjects', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->timestamps();
        });
        $schema->create('class_subjects', function (Blueprint $table) {
            $table->id();
            $table->foreignId('academic_year_id');
            $table->foreignId('class_id');
            $table->foreignId('subject_id');
            $table->string('pool_id')->nullable();
            $table->string('status');
            $table->timestamps();
        });
        $schema->create('rooms', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->timestamps();
        });
        $schema->create('groups', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->timestamps();
        });
        $schema->create('schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id');
            $table->foreignId('class_subject_id');
            $table->foreignId('group_id')->nullable();
            $table->foreignId('teacher_id')->nullable();
            $table->foreignId('substitute_teacher_id')->nullable();
            $table->foreignId('for_class_id')->nullable();
            $table->foreignId('room_id')->nullable();
            $table->date('schedule_date');
            $table->smallInteger('day_of_week');
            $table->time('start_time');
            $table->time('end_time');
            $table->string('status');
            $table->timestamps();
        });
        $schema->create('lesson_periods', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id')->nullable();
            $table->string('grade_group');
            $table->smallInteger('period_number');
            $table->string('label')->nullable();
            $table->time('start_time');
            $table->time('end_time');
            $table->timestamps();
        });
        $schema->create('student_attendances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id');
            $table->foreignId('school_class_id');
            $table->foreignId('student_id');
            $table->date('date');
            $table->string('status');
            $table->text('comment')->nullable();
            $table->timestamps();
        });
    }

    /**
     * One school with one class of two current students, one former student,
     * a week of lessons and two days of attendance.
     */
    private function seedTuron(): void
    {
        $db = DB::connection('turon');
        $insert = fn (string $table, array $row): int => $db->table($table)->insertGetId($row);

        $branch = $insert('branches', ['name' => 'Furqat', 'branch_type' => 'school']);
        $insert('branches', ['name' => 'Markaz', 'branch_type' => 'head_office', 'is_head_office' => true]);
        $year = $insert('academic_years', ['name' => '2026-2027', 'start_date' => '2026-09-01', 'end_date' => '2027-05-31', 'status' => 'active']);
        $homeroom = $insert('teachers', ['branch_id' => $branch, 'first_name' => 'Dilnoza', 'last_name' => 'Karimova']);
        $substitute = $insert('teachers', ['branch_id' => $branch, 'first_name' => 'Jasur', 'last_name' => 'Tursunov']);
        $class = $insert('classes', ['branch_id' => $branch, 'homeroom_teacher_id' => $homeroom, 'name' => '5-A', 'level' => 5, 'status' => 'active']);
        $otherClass = $insert('classes', ['branch_id' => $branch, 'name' => '5-B', 'level' => 5, 'status' => 'inactive']);

        $zarina = $insert('students', ['branch_id' => $branch, 'first_name' => 'Zarina', 'last_name' => 'Valiyeva', 'passport_number' => 'AA1234567', 'status' => 'active']);
        $bobur = $insert('students', ['branch_id' => $branch, 'first_name' => 'Bobur', 'last_name' => 'Aliyev', 'middle_name' => 'Akmalovich', 'status' => 'active']);
        $former = $insert('students', ['branch_id' => $branch, 'first_name' => 'Old', 'last_name' => 'Aaron', 'status' => 'left']);
        foreach ([[$zarina, 'active'], [$bobur, 'active'], [$former, 'left']] as [$student, $status]) {
            $insert('student_enrollments', ['student_id' => $student, 'academic_year_id' => $year, 'branch_id' => $branch, 'class_id' => $class, 'status' => $status]);
        }

        $math = $insert('subjects', ['name' => 'Matematika']);
        $english = $insert('subjects', ['name' => 'Ingliz tili']);
        $mathForClass = $insert('class_subjects', ['academic_year_id' => $year, 'class_id' => $class, 'subject_id' => $math, 'status' => 'active']);
        $englishForClass = $insert('class_subjects', ['academic_year_id' => $year, 'class_id' => $class, 'subject_id' => $english, 'pool_id' => 'pool-1', 'status' => 'active']);
        $englishPooled = $insert('class_subjects', ['academic_year_id' => $year, 'class_id' => $otherClass, 'subject_id' => $english, 'pool_id' => 'pool-1', 'status' => 'active']);
        $room = $insert('rooms', ['name' => '204']);
        $group = $insert('groups', ['name' => 'B guruh']);

        $lesson = fn (int $classSubject, string $date, array $extra = []): int => $insert('schedules', [
            'branch_id' => $branch, 'class_subject_id' => $classSubject, 'teacher_id' => $homeroom, 'room_id' => $room,
            'schedule_date' => $date, 'day_of_week' => Carbon::parse($date)->dayOfWeekIso, 'start_time' => '08:30:00', 'end_time' => '09:15:00', 'status' => 'active',
            ...$extra,
        ]);
        $lesson($mathForClass, '2026-12-21');
        $lesson($englishPooled, '2026-12-22', ['group_id' => $group, 'substitute_teacher_id' => $substitute, 'start_time' => '09:25:00', 'end_time' => '10:10:00']);
        $lesson($englishPooled, '2026-12-22', ['for_class_id' => $otherClass]);
        $lesson($englishForClass, '2026-12-23', ['status' => 'cancelled']);
        $lesson($mathForClass, '2026-12-28');

        foreach ([[1, '08:30:00', '09:15:00'], [2, '09:25:00', '10:10:00']] as [$number, $start, $end]) {
            $insert('lesson_periods', ['grade_group' => 'middle', 'period_number' => $number, 'label' => "{$number}-dars", 'start_time' => $start, 'end_time' => $end]);
        }
        $insert('lesson_periods', ['grade_group' => 'high', 'period_number' => 1, 'start_time' => '08:00:00', 'end_time' => '08:45:00']);

        $insert('student_attendances', ['branch_id' => $branch, 'school_class_id' => $class, 'student_id' => $zarina, 'date' => '2026-12-22', 'status' => 'present']);
        $insert('student_attendances', ['branch_id' => $branch, 'school_class_id' => $class, 'student_id' => $zarina, 'date' => '2026-12-23', 'status' => 'absent']);
        $insert('student_attendances', ['branch_id' => $branch, 'school_class_id' => $class, 'student_id' => $former, 'date' => '2026-12-22', 'status' => 'present']);

        $this->ids = ['branch' => $branch, 'class' => $class];
    }
}
