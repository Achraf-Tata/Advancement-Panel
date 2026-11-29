window.GMS_DATA = window.GMS_DATA || {};

window.GMS_DATA.engineering = [
  {
    id: "metrics",
    icon: "MT",
    cssClass: "section-metrics",
    title: "Code Smells & Metrics",
    sub: "CK metrics suite: WMC, CBO, LCOM, RFC, DIT before and after comparison",
    tasks: [
      {
        id: "MET-01", title: "Catalog Initial Code Smells", priority: "P1",
        desc: "Document God Class, Long Method, Feature Envy, Data Clumps, and Primitive Obsession.",
        guidance: {
          what: [
            "Document concrete smells in the original codebase before changing them.",
            "Include God Class (AfterLoginController), Long Method (doLogin), Feature Envy, Duplicated Code (SMTP setup), and Primitive Obsession."
          ],
          how: [
            "Record each smell in Docs/Refactoring_Report.md with exact file name, line range, and impact.",
            "Map each smell to the SOLID principle or GoF pattern that resolves it."
          ],
          files: ["Docs/Refactoring_Report.md"]
        }
      },
      {
        id: "MET-02", title: "Compute Baseline CK Metrics", priority: "P1",
        desc: "Measure WMC, CBO, LCOM, RFC, and DIT on the original classes prior to refactoring.",
        guidance: {
          what: [
            "WMC measures method complexity per class; CBO measures external class coupling; LCOM measures cohesion gaps.",
            "Baseline numbers prove measurable improvement after refactoring."
          ],
          how: [
            "Compile the baseline commit and run ckjm or IntelliJ MetricsReloaded.",
            "Save raw measurements in Docs/metrics-before.txt.",
            "Summarize key classes (AfterLoginController, LoginController, memberData) in a table."
          ],
          files: ["Docs/metrics-before.txt", "Docs/Refactoring_Report.md"]
        }
      },
      {
        id: "MET-03", title: "Compute Post-Refactoring CK Metrics", priority: "P1",
        desc: "Re-run CK metrics after refactoring and build a before/after comparison table.",
        guidance: {
          what: [
            "Run the exact same measurement tool on target/classes after refactoring.",
            "Verify WMC, CBO, and LCOM drop sharply in controllers while cohesion improves across services."
          ],
          how: [
            "Save post-refactoring output to Docs/metrics-after.txt.",
            "Create a side-by-side table in Docs/Refactoring_Report.md showing percentage deltas.",
            "Explain expected shifts (such as slightly higher NOC/DIT where inheritance hierarchies were introduced)."
          ],
          files: ["Docs/metrics-after.txt", "Docs/Refactoring_Report.md"]
        }
      },
      {
        id: "MET-04", title: "Configure Static Analysis Plugins", priority: "P2",
        desc: "Add Checkstyle or SpotBugs to pom.xml to enforce automated quality gates.",
        guidance: {
          what: [
            "Static analysis catches style drift, dead stores, unclosed streams, and potential null dereferences automatically.",
            "Integrating into Maven makes checks repeatable locally and in CI."
          ],
          how: [
            "Add maven-checkstyle-plugin and spotbugs-maven-plugin to pom.xml.",
            "Run .\\mvnw.cmd verify to generate reports in target/site/.",
            "Fix reported high-severity issues."
          ],
          files: ["pom.xml", "checkstyle.xml", ".github/workflows/ci.yml"]
        }
      }
    ]
  },
  {
    id: "security",
    icon: "SC",
    cssClass: "section-security",
    title: "Security & Infrastructure Hardening",
    sub: "PreparedStatements, BCrypt password hashing, SLF4J structured logging",
    tasks: [
      {
        id: "SEC-01", title: "Eliminate SQL Injection with PreparedStatement", priority: "P0",
        desc: "Replace every string-concatenated SQL query with parameterized PreparedStatement calls.",
        guidance: {
          what: [
            "Raw string concatenation in SQL queries allows authentication bypass and arbitrary SQL execution.",
            "PreparedStatement binds parameter values safely outside SQL syntax."
          ],
          how: [
            "Use SELECT ... WHERE email = ? with ps.setString(1, email).",
            "Apply parameterization across every repository query (login, signup, member CRUD, coach CRUD, payments).",
            "Verify zero concatenated SQL strings remain via grep audit."
          ],
          files: ["MySQLUserRepository.java", "MySQLMemberRepository.java", "MySQLCoachRepository.java"]
        }
      },
      {
        id: "SEC-02", title: "BCrypt Password Hashing", priority: "P0",
        desc: "Hash user passwords with salted BCrypt and verify hashes during login.",
        guidance: {
          what: [
            "Plaintext passwords in the user table expose credentials immediately on any leak.",
            "jBCrypt is already configured in pom.xml."
          ],
          how: [
            "Wrap BCrypt.hashpw(raw, BCrypt.gensalt(12)) and BCrypt.checkpw(raw, hash) behind a PasswordEncoder interface.",
            "Hash passwords on signup and password reset/change before saving.",
            "Update seed passwords in data.sql to valid BCrypt hashes."
          ],
          files: ["PasswordEncoder.java", "BCryptPasswordEncoder.java", "AuthServiceImpl.java", "src/main/resources/db/data.sql"]
        }
      },
      {
        id: "SEC-03", title: "SLF4J Structured Logging", priority: "P1",
        desc: "Replace System.out.println and printStackTrace with parameterized SLF4J loggers.",
        guidance: {
          what: [
            "slf4j-api and slf4j-simple are already configured in pom.xml.",
            "Structured logging provides timestamps, severity levels, and class context without leaking sensitive values."
          ],
          how: [
            "Declare private static final Logger logger = LoggerFactory.getLogger(ClassName.class);.",
            "Never log plaintext passwords or database secrets.",
            "Remove all System.out.println / System.err.println / e.printStackTrace() calls."
          ],
          files: ["All service, repository, and config classes"]
        }
      }
    ]
  },
  {
    id: "testing",
    icon: "TS",
    cssClass: "section-testing",
    title: "Software Testing & TDD",
    sub: "JUnit 5, Mockito, H2 integration tests, Black-box EP/BVA, JaCoCo coverage",
    tasks: [
      {
        id: "TEST-TDD-01", title: "Document TDD Cycle in Git History", priority: "P0",
        desc: "Demonstrate Red-Green-Refactor commit cadence when building new domain services.",
        guidance: {
          what: [
            "Red: commit failing unit test defining expected behavior.",
            "Green: commit minimal implementation making the test pass.",
            "Refactor: clean up duplication/structure with tests staying green."
          ],
          how: [
            "Follow test: / feat: / refactor: commit prefixes for core services like AuthService and BillingService.",
            "Keep commits small so git log clearly proves test-first development."
          ],
          files: ["git history", "src/test/java/"]
        }
      },
      {
        id: "TEST-BB-01", title: "Black-Box Tests (EP & BVA)", priority: "P1",
        desc: "Test input partitions and boundary conditions for email, age, dates, and payments.",
        guidance: {
          what: [
            "Equivalence Partitioning covers valid and invalid classes with minimal redundant cases.",
            "Boundary Value Analysis tests exact edges: empty, zero, negative, minimum valid, maximum valid."
          ],
          how: [
            "Use @ParameterizedTest with @CsvSource and @ValueSource in JUnit 5.",
            "Test ValidationUtils, MemberValidator, and BillingService discount boundaries.",
            "Document partition tables briefly in test class Javadoc or report."
          ],
          files: ["test/ValidationUtilsTest.java", "test/MemberValidatorTest.java", "test/BillingServiceTest.java"]
        }
      },
      {
        id: "TEST-UNIT-01", title: "Unit Tests for Domain and Service Layer", priority: "P0",
        desc: "Write fast isolated JUnit 5 tests following Arrange-Act-Assert.",
        guidance: {
          what: [
            "Unit tests verify business logic in milliseconds without hitting MySQL or SMTP.",
            "Structure every test clearly into Arrange, Act, and Assert phases using AssertJ."
          ],
          how: [
            "Cover AuthService, MemberService, CoachService, BillingService, and domain state transitions.",
            "Name test methods after expected behavior (login_returnsSession_whenPasswordMatches).",
            "Run via .\\mvnw.cmd test."
          ],
          files: ["test/AuthServiceTest.java", "test/MemberServiceTest.java", "test/BillingServiceTest.java"]
        }
      },
      {
        id: "TEST-INTEG-01", title: "Repository Integration Tests with H2", priority: "P0",
        desc: "Verify all SQL statements and schema constraints against H2 in-memory MySQL mode.",
        guidance: {
          what: [
            "Unit tests with mocks cannot prove SQL syntax or column mappings are right.",
            "application-test.properties already configures H2 in MySQL compatibility mode."
          ],
          how: [
            "Load schema.sql before each test and clean tables between test cases.",
            "Test CRUD round-trips (save, findById, findAll, update, delete) for User, Member, and Coach repositories.",
            "Verify duplicate key and missing record behaviors."
          ],
          files: ["test/UserRepositoryTest.java", "test/MemberRepositoryTest.java", "test/CoachRepositoryTest.java"]
        }
      },
      {
        id: "TEST-MOCK-01", title: "Service Tests with Mockito Stubs and Mocks", priority: "P0",
        desc: "Isolate services with @Mock collaborators and verify behavioral interactions.",
        guidance: {
          what: [
            "Stub repository return values with when(...).thenReturn(...) and verify side effects like notification dispatch.",
            "Confirm failure paths never invoke downstream side effects."
          ],
          how: [
            "Annotate tests with @ExtendWith(MockitoExtension.class).",
            "Verify notificationSender.send(...) runs once on successful registration and zero times on validation failure.",
            "Test exception propagation cleanly."
          ],
          files: ["test/MemberServiceTest.java", "test/GymManagementFacadeTest.java"]
        }
      },
      {
        id: "TEST-COV-01", title: "Configure JaCoCo Code Coverage", priority: "P1",
        desc: "Add jacoco-maven-plugin to generate coverage reports and enforce branch thresholds.",
        guidance: {
          what: [
            "JaCoCo tracks line and branch coverage across service, domain, and repository packages.",
            "Enforce a minimum threshold (70% branch coverage on core packages) during verify."
          ],
          how: [
            "Add jacoco-maven-plugin prepare-agent, report, and check goals to pom.xml.",
            "Exclude pure JavaFX FXML binding classes if headless UI tests are not run.",
            "Run .\\mvnw.cmd verify and inspect target/site/jacoco/index.html."
          ],
          files: ["pom.xml"]
        }
      }
    ]
  },
  {
    id: "api",
    icon: "AP",
    cssClass: "section-api",
    title: "REST API & Microservices",
    sub: "RESTful endpoints, OpenAPI / Swagger documentation, JWT authentication",
    tasks: [
      {
        id: "API-01", title: "Design and Expose RESTful API Endpoints", priority: "P1",
        desc: "Expose /api/v1/members, /coaches, and /payments reusing the refactored service layer.",
        guidance: {
          what: [
            "Because business logic lives in services decoupled from JavaFX, an HTTP API can reuse the exact same services.",
            "Use Javalin (lightweight embedded server) or Spring Boot Web."
          ],
          how: [
            "Map GET, POST, PUT/PATCH, and DELETE endpoints with proper HTTP status codes (200, 201, 204, 400, 404).",
            "Serialize and deserialize DTOs via Jackson.",
            "Add a unified JSON exception handler mapping ValidationException -> 400 and EntityNotFoundException -> 404."
          ],
          files: ["api/ApiServer.java", "api/MemberApiController.java", "api/CoachApiController.java", "api/PaymentApiController.java"]
        }
      },
      {
        id: "API-02", title: "OpenAPI / Swagger Documentation", priority: "P2",
        desc: "Generate and serve an interactive OpenAPI 3.0 specification for all REST routes.",
        guidance: {
          what: [
            "OpenAPI spec documents endpoints, request schemas, and error responses for API consumers and grading review.",
            "Expose Swagger UI at /docs or /swagger-ui."
          ],
          how: [
            "Configure Javalin OpenAPI plugin or springdoc-openapi.",
            "Annotate request/response DTOs and status codes.",
            "Export openapi.json into Docs/api/."
          ],
          files: ["pom.xml", "Docs/api/openapi.json"]
        }
      },
      {
        id: "API-03", title: "JWT Authentication for API Endpoints", priority: "P2",
        desc: "Protect REST routes with stateless JSON Web Token validation.",
        guidance: {
          what: [
            "POST /api/v1/auth/login verifies credentials via AuthService and returns a signed JWT.",
            "Protected routes validate Authorization: Bearer <token> before proceeding."
          ],
          how: [
            "Add auth0 java-jwt or jjwt dependency to pom.xml.",
            "Create JwtTokenService (issue + verify) and an HTTP before-filter checking Bearer tokens.",
            "Load signing secret from environment variables, never hardcoded in source."
          ],
          files: ["api/AuthApiController.java", "api/JwtFilter.java", "api/JwtTokenService.java"]
        }
      }
    ]
  },
  {
    id: "docker",
    icon: "DK",
    cssClass: "section-docker",
    title: "Docker & Containerization",
    sub: "Multi-stage Dockerfile, Docker Compose with MySQL, environment templates",
    tasks: [
      {
        id: "DOCK-01", title: "Multi-Stage Dockerfile", priority: "P1",
        desc: "Compile and package with JDK 17 in build stage; run lean JRE image in runtime stage.",
        guidance: {
          what: [
            "Multi-stage builds keep production containers minimal by excluding Maven caches and source files.",
            "Uses eclipse-temurin:17 base images matching Java 17 in pom.xml."
          ],
          how: [
            "Build stage: copy pom.xml and mvnw, resolve dependencies, copy src, run package.",
            "Runtime stage: copy built JAR from build stage, configure non-root user, set ENTRYPOINT.",
            "Verify container startup locally with docker build and docker run."
          ],
          files: ["Dockerfile", ".dockerignore"]
        }
      },
      {
        id: "DOCK-02", title: "Docker Compose Multi-Service Setup", priority: "P1",
        desc: "Orchestrate MySQL 8, schema initialization, and application containers together.",
        guidance: {
          what: [
            "docker compose up starts the database and application stack automatically.",
            "Mount schema.sql and data.sql into /docker-entrypoint-initdb.d/ for automatic DB initialization."
          ],
          how: [
            "Define db service using mysql:8.0 with healthcheck (mysqladmin ping) and persistent volume.",
            "Define app service using depends_on with condition: service_healthy.",
            "Pass DB connection parameters through environment variables."
          ],
          files: ["docker-compose.yml"]
        }
      },
      {
        id: "DOCK-03", title: "Environment Configuration Files", priority: "P1",
        desc: "Provide .env.example template and ignore real .env secrets in Git.",
        guidance: {
          what: [
            "Keep real passwords and SMTP secrets out of version control.",
            ".env.example documents every required variable with safe placeholder values."
          ],
          how: [
            "Create .env.example with MYSQL_HOST, MYSQL_PORT, MYSQL_DATABASE, MYSQL_USER, MYSQL_PASSWORD, JWT_SECRET.",
            "Ensure .env is listed in .gitignore.",
            "Support reading environment variable overrides inside configuration loader."
          ],
          files: [".env.example", ".gitignore", "application.properties"]
        }
      }
    ]
  },
  {
    id: "cicd",
    icon: "CI",
    cssClass: "section-cicd",
    title: "CI/CD & Automation",
    sub: "GitHub Actions pipeline, coverage artifacts, branch and commit conventions",
    tasks: [
      {
        id: "CICD-01", title: "GitHub Actions CI Pipeline", priority: "P1",
        desc: "Run automated compile and JUnit 5 test suite on every push and pull request.",
        guidance: {
          what: [
            "Every push or pull request triggers an automated build on GitHub Actions.",
            "Failing tests block merges and catch regressions immediately."
          ],
          how: [
            "Create .github/workflows/ci.yml triggering on push and pull_request.",
            "Configure actions/checkout@v4 and actions/setup-java@v4 (temurin 17 with maven cache).",
            "Execute ./mvnw verify (granting chmod +x mvnw on Linux runners)."
          ],
          files: [".github/workflows/ci.yml"]
        }
      },
      {
        id: "CICD-02", title: "Coverage & Static Analysis Reporting in CI", priority: "P2",
        desc: "Upload JaCoCo coverage and Checkstyle/SpotBugs reports as build artifacts.",
        guidance: {
          what: [
            "Persisting target/site/jacoco as a workflow artifact lets reviewers inspect branch coverage per build.",
            "Failing the build below minimum coverage keeps quality consistent."
          ],
          how: [
            "Add actions/upload-artifact step pointing to target/site/jacoco/.",
            "Optionally upload surefire XML test reports when tests fail."
          ],
          files: [".github/workflows/ci.yml", "pom.xml"]
        }
      },
      {
        id: "CICD-03", title: "Conventional Commits and Branch Strategy", priority: "P2",
        desc: "Adopt feat:, fix:, refactor:, test:, docs: prefixes and feature branches.",
        guidance: {
          what: [
            "Consistent commit prefixes document architectural changes and TDD progression.",
            "Feature branches (feat/SRP-01) isolate parallel work between two developers cleanly."
          ],
          how: [
            "Work on short-lived branches named after task IDs.",
            "Merge into main via reviewed pull requests once CI is green."
          ],
          files: ["git history"]
        }
      }
    ]
  },
  {
    id: "uml",
    icon: "UM",
    cssClass: "section-uml",
    title: "Software Modeling & UML Artifacts",
    sub: "Use Case, Class, Sequence, Activity, Statechart, and Package diagrams",
    tasks: [
      {
        id: "UML-UC-01", title: "Use Case Diagrams & Textual Specifications", priority: "P1",
        desc: "Model actors, system boundary, <<include>> and <<extend>> relationships, and main flows.",
        guidance: {
          what: [
            "Identify actors (Admin, Member, Coach, EmailSystem) and core use cases (Login, Register Member, Manage Coaches, Process Payment, Export Reports).",
            "Show <<include>> and <<extend>> stereotypes accurately."
          ],
          how: [
            "Author PlantUML source in Docs/diagrams/use-case.puml and export PNG/SVG.",
            "Write structured textual specifications (preconditions, main flow, alternative flows, postconditions) for Register Member and Login."
          ],
          files: ["Docs/diagrams/use-case.puml"]
        }
      },
      {
        id: "UML-CLS-01", title: "Before and After Class Diagrams", priority: "P1",
        desc: "Contrast original God Object coupling with the clean layered and pattern-based design.",
        guidance: {
          what: [
            "Before diagram visualizes AfterLoginController tightly coupled to JDBC, JavaMail, Jasper, and static data.",
            "After diagram shows interfaces, inheritance, composition, aggregation, and multiplicities."
          ],
          how: [
            "Create Docs/diagrams/class-before.puml and Docs/diagrams/class-after.puml.",
            "Include visibility markers (+, -, #), multiplicities, and realization/dependency arrows.",
            "Align class and interface names 1-to-1 with actual refactored Java code."
          ],
          files: ["Docs/diagrams/class-before.puml", "Docs/diagrams/class-after.puml"]
        }
      },
      {
        id: "UML-SEQ-01", title: "Sequence Diagrams", priority: "P1",
        desc: "Draw interaction diagrams with alt/opt/loop combined fragments for key flows.",
        guidance: {
          what: [
            "Cover Login (valid/invalid alt fragment), Register Member (Facade + Observer event flow), and Export Report (Template Method).",
            "Show lifelines, activation bars, synchronous calls, and return messages."
          ],
          how: [
            "Create PlantUML files in Docs/diagrams/ for login, registration, and report export.",
            "Export rendered images for inclusion in the final report."
          ],
          files: ["Docs/diagrams/seq-login.puml", "Docs/diagrams/seq-register.puml", "Docs/diagrams/seq-report.puml"]
        }
      },
      {
        id: "UML-ACT-01", title: "Activity Diagrams with Swimlanes", priority: "P1",
        desc: "Model member registration and billing workflows partitioned by system swimlanes.",
        guidance: {
          what: [
            "Activity diagrams trace control flow with decision diamonds, forks, joins, and swimlane partitions.",
            "Swimlanes separate Admin UI, Validation/Service, Database, and Email Adapter steps."
          ],
          how: [
            "Create Docs/diagrams/activity-registration.puml with swimlanes.",
            "Show parallel fork/join when persisting the member and publishing registration notifications."
          ],
          files: ["Docs/diagrams/activity-registration.puml"]
        }
      },
      {
        id: "UML-ST-01", title: "Statechart — Membership Lifecycle", priority: "P2",
        desc: "Model state transitions matching the State pattern implementation.",
        guidance: {
          what: [
            "States: PendingPayment, Active, DueSoon, Expired, Suspended.",
            "Each transition specifies trigger event, guard condition, and side-effect action."
          ],
          how: [
            "Create Docs/diagrams/state-membership.puml matching MembershipState classes.",
            "Include initial pseudostate, transition labels [guard] / action, and final state."
          ],
          files: ["Docs/diagrams/state-membership.puml"]
        }
      },
      {
        id: "UML-PKG-01", title: "Package Diagram & ArchUnit Rules", priority: "P2",
        desc: "Document package dependency boundaries and enforce them with ArchUnit tests.",
        guidance: {
          what: [
            "Visualize strict downward dependencies: controller -> service -> repository -> model, with infrastructure implementing ports.",
            "Ensure zero cycles between packages."
          ],
          how: [
            "Create Docs/diagrams/package.puml.",
            "Add ArchUnit JUnit rules asserting repositories never depend on controllers."
          ],
          files: ["Docs/diagrams/package.puml", "test/ArchitectureTest.java"]
        }
      }
    ]
  }
];
