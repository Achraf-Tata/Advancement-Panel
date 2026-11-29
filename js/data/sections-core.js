window.GMS_DATA = window.GMS_DATA || {};

window.GMS_DATA.core = [
  {
    id: "arch",
    icon: "AR",
    cssClass: "section-arch",
    title: "Architecture & Structural Refactoring",
    sub: "Layered MVC, Hexagonal, DTO, Session Management",
    tasks: [
      {
        id: "ARCH-01", title: "Transition to N-Tier Layered Architecture", priority: "P0",
        desc: "Separate presentation, service, domain, and data access layers.",
        guidance: {
          what: [
            "Create packages: controller (UI only), service (business logic), repository (data access), model (domain entities).",
            "Controllers call services. Services call repositories. No SQL or JavaMail in controllers.",
            "Move each functional block: auth -> AuthService, member CRUD -> MemberService, billing -> BillingService."
          ],
          how: [
            "Start with LoginController: extract login query to UserRepository.findByEmail.",
            "Replace every DriverManager call in controllers with a repository or service method call.",
            "Services receive repository interfaces as constructor parameters."
          ],
          files: ["LoginController.java", "AfterLoginController.java", "AuthService.java", "MemberService.java", "UserRepository.java"]
        }
      },
      {
        id: "ARCH-02", title: "Hexagonal / Ports & Adapters", priority: "P1",
        desc: "Define incoming ports (use cases) and outgoing ports (persistence, notifications, reports).",
        guidance: {
          what: [
            "Incoming port: interface AuthUseCase with method login(email, password).",
            "Outgoing port: interface NotificationPort with method sendWelcomeEmail(member).",
            "Core domain logic must compile with zero JavaFX, MySQL, or JavaMail imports."
          ],
          how: [
            "Map dependency direction before coding: UI -> UseCase -> Domain <- Port <- Adapter.",
            "Create gym3.port.in and gym3.port.out packages.",
            "Place each adapter (JavaMailAdapter, MySQLUserRepository) inside gym3.infrastructure."
          ],
          files: ["gym3/port/in/AuthUseCase.java", "gym3/port/out/NotificationPort.java", "gym3/infrastructure/mail/JavaMailAdapter.java"]
        }
      },
      {
        id: "ARCH-03", title: "Eliminate Global Static State (data.java)", priority: "P0",
        desc: "Replace public static String useremail with a proper session object.",
        guidance: {
          what: [
            "data.java holds useremail as a public static field shared across all controllers.",
            "Create a UserSession class with private fields and explicit getters.",
            "Pass UserSession to controllers via constructor injection or session context."
          ],
          how: [
            "Create UserSession.java with email, username, and role fields.",
            "Instantiate it on successful login and pass it into subsequent controllers via FXMLLoader controller factory.",
            "Delete data.java once all static references are replaced."
          ],
          files: ["data.java", "UserSession.java", "LoginController.java", "AfterLoginController.java", "MyProfController.java"]
        }
      },
      {
        id: "ARCH-04", title: "Data Transfer Objects (DTOs) and Mappers", priority: "P1",
        desc: "Create DTOs to decouple database records from the UI layer.",
        guidance: {
          what: [
            "A DTO carries only the fields the UI needs, without leaking JDBC types or persistence internals.",
            "Create MemberRegistrationDTO for forms, MemberDisplayDTO for tables, and PaymentDTO for billing.",
            "A Mapper class converts between domain entities and DTOs."
          ],
          how: [
            "Create a DTO matching each form or table view.",
            "Implement MemberMapper.toDTO(Member m) and MemberMapper.fromDTO(MemberRegistrationDTO dto).",
            "Controllers pass DTOs to services; services convert to and from domain entities."
          ],
          files: ["dto/MemberRegistrationDTO.java", "dto/MemberDisplayDTO.java", "dto/PaymentDTO.java", "mapper/MemberMapper.java"]
        }
      }
    ]
  },
  {
    id: "solid",
    icon: "SO",
    cssClass: "section-solid",
    title: "SOLID Principles",
    sub: "SRP, OCP, LSP, ISP, DIP applied across all controllers, models, and services",
    tasks: [
      {
        id: "SRP-01", title: "SRP — Decompose AfterLoginController (63 KB)", priority: "P0",
        desc: "Extract SQL persistence, email dispatch, Jasper export, and validation out of the God Object.",
        guidance: {
          what: [
            "AfterLoginController currently mixes UI bindings, 20 raw SQL queries, SMTP email setup, JasperReports export, and validation.",
            "A class should have only one reason to change: UI event coordination.",
            "Target: 0 SQL statements, 0 SMTP code, and 0 JasperReports imports in AfterLoginController."
          ],
          how: [
            "Move member and coach queries to MemberRepository and CoachRepository.",
            "Move payment email logic to EmailNotificationService.",
            "Move report generation calls to JasperReportExporter via ReportService.",
            "Move field validation rules to MemberValidator and CoachValidator."
          ],
          files: ["AfterLoginController.java", "MemberRepository.java", "CoachRepository.java", "EmailNotificationService.java", "JasperReportExporter.java"]
        }
      },
      {
        id: "SRP-02", title: "SRP — Decompose LoginController", priority: "P0",
        desc: "Separate connectivity checks, regex validation, SQL authentication, and scene navigation.",
        guidance: {
          what: [
            "LoginController combines DNS pinging, email regex checks, JDBC querying, password comparison, and JavaFX scene loading.",
            "Each responsibility belongs in its own focused unit."
          ],
          how: [
            "Remove the InetAddress.getByName check from LoginController.",
            "Move email format checks to EmailValidator.isValid(email).",
            "Move database lookup to UserRepository.findByEmail(email) and password checking to AuthService.",
            "Delegate scene switching to SceneNavigator."
          ],
          files: ["LoginController.java", "EmailValidator.java", "UserRepository.java", "AuthService.java"]
        }
      },
      {
        id: "SRP-03", title: "SRP — Decompose Account Lifecycle Controllers", priority: "P1",
        desc: "Strip direct SQL, OTP generation, and SMTP sending from Signup, Password, Profile, and Delete controllers.",
        guidance: {
          what: [
            "SignupController, ForgetPasswordController, RecoveryAccountController, ChangePasswordController, DeleteAccountController, and MyProfController each execute direct SQL and email code.",
            "Controllers should delegate account lifecycle operations to AuthService and UserProfileService."
          ],
          how: [
            "Extract signup persistence and duplicate-email checks into AuthService.register(SignupDTO).",
            "Extract OTP generation and email verification into PasswordResetService.",
            "Extract password updates and account deletion into UserProfileService.",
            "Controllers retain only FXML field bindings and DialogHelper calls."
          ],
          files: ["SignupController.java", "ForgetPasswordController.java", "RecoveryAccountController.java", "ChangePasswordController.java", "DeleteAccountController.java", "MyProfController.java"]
        }
      },
      {
        id: "SRP-04", title: "SRP — Separate Domain Entities from JavaFX Properties", priority: "P1",
        desc: "Decouple pure domain entities (Member, Coach) from JavaFX TableView model bindings.",
        guidance: {
          what: [
            "memberData.java and coachData.java couple domain attributes directly with UI presentation concerns.",
            "Pure domain classes must not depend on javafx.* packages so services and tests stay framework-agnostic."
          ],
          how: [
            "Create clean POJO domain classes Member and Coach in gym3.model.domain.",
            "Keep JavaFX property wrappers inside dedicated presentation DTOs or viewmodels.",
            "Use a mapper to convert between domain entities and TableView row models."
          ],
          files: ["memberData.java", "coachData.java", "model/domain/Member.java", "model/domain/Coach.java"]
        }
      },
      {
        id: "OCP-01", title: "OCP — Extensible Payment System", priority: "P1",
        desc: "Define PaymentProcessor interface so new payment methods never modify existing billing code.",
        guidance: {
          what: [
            "Adding a new payment method currently requires modifying conditional branches in billing logic.",
            "Open for extension, closed for modification: define interface PaymentProcessor { Receipt process(PaymentRequest request); }."
          ],
          how: [
            "Implement CashPaymentProcessor, CardPaymentProcessor, and OnlinePaymentProcessor.",
            "BillingService accepts a PaymentProcessor abstraction rather than branching on payment type strings.",
            "Register processors in a map or factory keyed by PaymentMethod enum."
          ],
          files: ["PaymentProcessor.java", "CashPaymentProcessor.java", "CardPaymentProcessor.java", "BillingService.java"]
        }
      },
      {
        id: "OCP-02", title: "OCP — Extensible Discount Policy", priority: "P1",
        desc: "Create DiscountStrategy interface so new discount types never touch BillingService.",
        guidance: {
          what: [
            "Hard-coded discount rates inside if-else chains violate OCP.",
            "Define interface DiscountStrategy { double apply(double baseAmount); }."
          ],
          how: [
            "Implement NoDiscount, StudentDiscount (10%), AnnualPrepayDiscount (15%), and VIPDiscount (20%).",
            "Pass the selected DiscountStrategy into BillingService.calculateTotal(amount, discountStrategy).",
            "Adding a seasonal promo requires creating one new class."
          ],
          files: ["DiscountStrategy.java", "NoDiscount.java", "StudentDiscount.java", "VIPDiscount.java", "BillingService.java"]
        }
      },
      {
        id: "OCP-03", title: "OCP — Extensible Report Exporter", priority: "P1",
        desc: "Replace switch(reportType) conditionals with a polymorphic ReportExporter interface.",
        guidance: {
          what: [
            "Exporting member lists, coach lists, or invoices should not rely on branching inside controllers.",
            "Define interface ReportExporter { void export(ReportData data, OutputStream out); }."
          ],
          how: [
            "Create JasperPdfExporter, CsvReportExporter, and ExcelReportExporter implementations.",
            "ReportService looks up the exporter via a registry or factory without knowing concrete classes.",
            "Adding a new export format leaves ReportService untouched."
          ],
          files: ["ReportExporter.java", "JasperPdfExporter.java", "CsvReportExporter.java", "ReportService.java"]
        }
      },
      {
        id: "OCP-04", title: "OCP — Extensible Validation Rule Engine", priority: "P2",
        desc: "Define ValidationRule<T> interfaces so new field rules plug in without editing validators.",
        guidance: {
          what: [
            "Monolithic validateForm() methods grow every time a new gym rule is added.",
            "Compose validation from independent ValidationRule<T> implementations."
          ],
          how: [
            "Define interface ValidationRule<T> { Optional<String> validate(T target); }.",
            "Implement reusable rules: NonEmptyRule, EmailFormatRule, PositiveAmountRule, DateOrderRule.",
            "CompositeValidator<T> runs a list of rules and collects all failure messages."
          ],
          files: ["ValidationRule.java", "CompositeValidator.java", "MemberValidator.java"]
        }
      },
      {
        id: "LSP-01", title: "LSP — Refactor User & Stakeholder Hierarchy", priority: "P1",
        desc: "Define a GymAccount base contract that Member, Coach, and Admin satisfy consistently.",
        guidance: {
          what: [
            "Any subtype of GymAccount must be substitutable wherever GymAccount is expected.",
            "Avoid putting member-only methods on the base class where Coach would throw UnsupportedOperationException."
          ],
          how: [
            "Extract shared identity fields (id, name, email, phone, gender) into abstract class GymAccount.",
            "Keep subscription fields in Member and specialization/salary fields in Coach.",
            "Verify shared operations such as getDisplayName() work identically across all subtypes."
          ],
          files: ["GymAccount.java", "Member.java", "Coach.java", "Admin.java"]
        }
      },
      {
        id: "LSP-02", title: "LSP — Enforce Design by Contract on Subtypes", priority: "P2",
        desc: "Guarantee preconditions are not strengthened and postconditions are not weakened in overrides.",
        guidance: {
          what: [
            "If GymAccount guarantees getEmail() is never null, no subclass may return null or throw unexpected exceptions.",
            "Behavioral contracts must hold across polymorphic collections."
          ],
          how: [
            "Validate invariants in base constructors using Objects.requireNonNull.",
            "Audit every @Override method in Member, Coach, and Admin for stricter input checks or weaker guarantees.",
            "Add a JUnit test iterating a List<GymAccount> containing all subtypes and verifying contract invariants."
          ],
          files: ["GymAccount.java", "Member.java", "Coach.java", "GymAccountContractTest.java"]
        }
      },
      {
        id: "LSP-03", title: "LSP — Substitutable Repository Implementations", priority: "P1",
        desc: "Ensure MySQL, H2, and InMemory repository implementations honor identical behavioral contracts.",
        guidance: {
          what: [
            "Services depend on MemberRepository and UserRepository without knowing whether MySQL or H2 backs them.",
            "Both implementations must behave identically on empty results (Optional.empty()), duplicates, and deletes."
          ],
          how: [
            "Write a shared abstract contract test suite (MemberRepositoryContractTest) executed against both H2 and InMemory implementations.",
            "Ensure SQL dialect differences never leak into return values or exception types.",
            "Wrap vendor-specific SQLExceptions in a common DatabaseException."
          ],
          files: ["UserRepository.java", "MySQLUserRepository.java", "InMemoryUserRepository.java", "MemberRepositoryContractTest.java"]
        }
      },
      {
        id: "ISP-01", title: "ISP — Role-Specific Domain Interfaces", priority: "P1",
        desc: "Split fat domain contracts into Authenticatable, Exportable, Notifiable, and Payable.",
        guidance: {
          what: [
            "Clients should not be forced to depend on methods they do not use.",
            "A Coach receives notifications and appears in exports, while only Admins authenticate and Members pay subscriptions."
          ],
          how: [
            "Create narrow interfaces: Authenticatable, Notifiable, Exportable, Payable.",
            "Member implements Notifiable, Payable, Exportable.",
            "Coach implements Notifiable, Exportable. Admin implements Authenticatable, Notifiable."
          ],
          files: ["Authenticatable.java", "Notifiable.java", "Exportable.java", "Payable.java"]
        }
      },
      {
        id: "ISP-02", title: "ISP — Segregated Repository Interfaces", priority: "P1",
        desc: "Split ReadOnlyRepository from CrudRepository so read-only consumers cannot mutate state.",
        guidance: {
          what: [
            "Reporting and dashboard statistics services only query data; they should not depend on save() or delete().",
            "Define ReadOnlyRepository<T, ID> with findById, findAll, count."
          ],
          how: [
            "Create ReadOnlyRepository<T, ID> and have CrudRepository<T, ID> extend it with save and deleteById.",
            "ReportService and DashboardStatsService accept ReadOnlyRepository dependencies only.",
            "Keep full CrudRepository usage scoped to write services."
          ],
          files: ["ReadOnlyRepository.java", "CrudRepository.java", "MemberRepository.java"]
        }
      },
      {
        id: "ISP-03", title: "ISP — Segregated Service Ports (CQRS-Lite)", priority: "P2",
        desc: "Separate MemberQueryService from MemberCommandService for lean controller dependencies.",
        guidance: {
          what: [
            "A read-only view or report screen does not need member creation or deletion methods on its injected service.",
            "Splitting query and command interfaces keeps controller dependencies minimal."
          ],
          how: [
            "Define MemberQueryService (findAll, search, findById) and MemberCommandService (register, renew, delete).",
            "MemberServiceImpl can implement both interfaces.",
            "Inject only the narrow interface required by each controller or API handler."
          ],
          files: ["MemberQueryService.java", "MemberCommandService.java", "MemberServiceImpl.java"]
        }
      },
      {
        id: "DIP-01", title: "DIP — Invert Controller Dependencies", priority: "P0",
        desc: "Controllers must depend on service interfaces, never on DriverManager, SQL, or JavaMail classes.",
        guidance: {
          what: [
            "High-level UI controllers currently instantiate low-level JDBC connections directly.",
            "Invert dependencies so LoginController holds final AuthService and AfterLoginController holds MemberService / Facade."
          ],
          how: [
            "Define service interfaces: AuthService, MemberService, CoachService, BillingService.",
            "Remove all java.sql.* and javax.mail.* imports from controller classes.",
            "Accept required service interfaces in controller constructors."
          ],
          files: ["AuthService.java", "MemberService.java", "LoginController.java", "AfterLoginController.java"]
        }
      },
      {
        id: "DIP-02", title: "DIP — Invert Service Infrastructure Dependencies", priority: "P0",
        desc: "Services must depend on Repository, NotificationSender, and ReportPrinter abstractions.",
        guidance: {
          what: [
            "Business rules in services should not depend directly on MySQL JDBC queries, SMTP classes, or JasperReports libraries.",
            "Infrastructure adapters implement domain-defined interfaces."
          ],
          how: [
            "AuthServiceImpl depends on UserRepository and PasswordEncoder interfaces.",
            "MemberServiceImpl depends on MemberRepository and NotificationSender interfaces.",
            "Unit tests inject Mockito mocks for all outgoing dependencies with zero database setup."
          ],
          files: ["AuthServiceImpl.java", "MemberServiceImpl.java", "NotificationSender.java", "PasswordEncoder.java"]
        }
      },
      {
        id: "DIP-03", title: "DIP — Constructor Injection & Central IoC Factory", priority: "P1",
        desc: "Wire the full object graph in ServiceFactory using FXMLLoader.setControllerFactory.",
        guidance: {
          what: [
            "JavaFX instantiates controllers with no-arg constructors by default, forcing hidden static or new() dependencies.",
            "Configuring FXMLLoader.setControllerFactory enables clean constructor injection across all screens."
          ],
          how: [
            "Create ServiceFactory.java assembling DatabaseConnectionManager -> Repositories -> Services -> Controllers.",
            "Set loader.setControllerFactory(ServiceFactory::createController) in GYM3.java and SceneNavigator.",
            "Verify every controller receives its dependencies via constructor parameters."
          ],
          files: ["ServiceFactory.java", "GYM3.java", "SceneNavigator.java"]
        }
      }
    ]
  },
  {
    id: "prag",
    icon: "PR",
    cssClass: "section-prag",
    title: "Pragmatic Design Principles",
    sub: "DRY, KISS, YAGNI, Law of Demeter, SoC, Immutability, Fail-Fast, Resource Safety",
    tasks: [
      {
        id: "DRY-01", title: "DRY — Centralize Email Dispatch", priority: "P1",
        desc: "Eliminate duplicated JavaMail session setup across ForgetPassword, Recovery, Signup, and AfterLogin.",
        guidance: {
          what: [
            "SMTP host properties, Session.getInstance, Authenticator, and MimeMessage assembly are copy-pasted across multiple controllers.",
            "Any SMTP configuration or credential change currently requires editing several files."
          ],
          how: [
            "Create EmailNotificationService with a private createSession() helper and typed methods (sendOtp, sendWelcome, sendReceipt).",
            "Read SMTP host, port, username, and password from application.properties.",
            "Replace all inline Transport.send(...) blocks in controllers with service calls."
          ],
          files: ["EmailNotificationService.java", "ForgetPasswordController.java", "RecoveryAccountController.java", "SignupController.java", "AfterLoginController.java"]
        }
      },
      {
        id: "DRY-02", title: "DRY — Centralize JavaFX Alert / Dialog Helper", priority: "P2",
        desc: "Create DialogHelper to replace dozens of repeated Alert instantiation blocks.",
        guidance: {
          what: [
            "Identical Alert(AlertType.ERROR / INFORMATION / CONFIRMATION) setup code appears repeatedly in every controller.",
            "Centralizing alerts ensures uniform titles, headers, and modality."
          ],
          how: [
            "Create DialogHelper with static methods: showError(title, msg), showInfo(title, msg), confirm(title, msg).",
            "Replace inline Alert boilerplate in all 8 controllers.",
            "Optionally log errors through SLF4J inside showError."
          ],
          files: ["util/DialogHelper.java", "LoginController.java", "AfterLoginController.java", "SignupController.java"]
        }
      },
      {
        id: "DRY-03", title: "DRY — Centralize Scene Navigation & Stage Switching", priority: "P2",
        desc: "Remove duplicated FXMLLoader.load, Scene, and Stage boilerplate across controllers.",
        guidance: {
          what: [
            "Every controller duplicates 6-12 lines of FXMLLoader, Parent root, Scene, and Stage positioning logic.",
            "Centralizing navigation ensures controller factory injection works consistently on every screen change."
          ],
          how: [
            "Create SceneNavigator.navigateTo(Node sourceNode, String fxmlPath, ControllerFactory factory).",
            "Handle IOException cleanly inside SceneNavigator with logging and error dialog fallback.",
            "Replace all inline FXMLLoader blocks across controllers."
          ],
          files: ["util/SceneNavigator.java", "LoginController.java", "AfterLoginController.java", "MyProfController.java"]
        }
      },
      {
        id: "DRY-04", title: "DRY — Centralize Regex & Field Validation Helpers", priority: "P1",
        desc: "Extract duplicated email regex, phone checks, and empty-field checks into ValidationUtils.",
        guidance: {
          what: [
            "Email regex patterns and blank-field checks are repeated in LoginController, SignupController, ForgetPasswordController, and AfterLoginController.",
            "Duplicate regex definitions drift out of sync across screens."
          ],
          how: [
            "Create ValidationUtils with pre-compiled Pattern constants (EMAIL_PATTERN, PHONE_PATTERN).",
            "Provide methods: isValidEmail, isValidPhone, isPositiveNumber, requireNonBlank.",
            "Cover every helper method with @ParameterizedTest boundary cases."
          ],
          files: ["util/ValidationUtils.java", "LoginController.java", "SignupController.java", "AfterLoginController.java"]
        }
      },
      {
        id: "DRY-05", title: "DRY — Centralize JDBC ResultSet Row Mapping", priority: "P1",
        desc: "Introduce RowMapper<T> and JdbcHelper to eliminate repetitive ResultSet loops.",
        guidance: {
          what: [
            "Every query method repeats Connection, PreparedStatement, ResultSet while-loop, and SQLException handling.",
            "A lightweight RowMapper<T> removes query execution boilerplate from all repositories."
          ],
          how: [
            "Define functional interface RowMapper<T> { T map(ResultSet rs) throws SQLException; }.",
            "Create JdbcHelper with queryList(sql, mapper, params...), queryOne(...), and executeUpdate(...).",
            "Use JdbcHelper inside MySQLUserRepository, MySQLMemberRepository, and MySQLCoachRepository."
          ],
          files: ["repository/JdbcHelper.java", "repository/RowMapper.java", "MySQLMemberRepository.java", "MySQLCoachRepository.java"]
        }
      },
      {
        id: "KISS-01", title: "KISS — Remove 8.8.8.8 Network Ping Gate", priority: "P1",
        desc: "Delete the blocking Google DNS ping that gates local login and misleads offline users.",
        guidance: {
          what: [
            "LoginController pings InetAddress.getByName('8.8.8.8') before attempting local MySQL authentication.",
            "This freezes the JavaFX UI thread and falsely blocks logins when offline or behind a firewall."
          ],
          how: [
            "Delete the InetAddress reachability check completely.",
            "Let DatabaseConnectionManager handle database connectivity errors cleanly via SQLException.",
            "Display a specific database-unavailable message only if the DB connection actually fails."
          ],
          files: ["LoginController.java", "DatabaseConnectionManager.java"]
        }
      },
      {
        id: "KISS-02", title: "KISS — Replace Nested if-else Filtering with Streams", priority: "P2",
        desc: "Simplify table search and multi-condition filters into readable Java Stream pipelines.",
        guidance: {
          what: [
            "Nested loops and multi-branch if-else blocks make search/filtering in AfterLoginController hard to read and test.",
            "Java Streams express filtering predicates declaratively."
          ],
          how: [
            "Move filtering logic into MemberService.search(query, statusFilter).",
            "Use stream().filter(...) with small named Predicate helpers.",
            "Controller binds the returned list to FXCollections.observableArrayList(...)."
          ],
          files: ["AfterLoginController.java", "MemberService.java"]
        }
      },
      {
        id: "KISS-03", title: "KISS — Use java.time.LocalDate Instead of Raw Date Strings", priority: "P1",
        desc: "Replace fragile String date parsing and manual date math with LocalDate and ChronoUnit.",
        guidance: {
          what: [
            "Membership startDate and endDate are stored and manipulated as raw Strings or legacy java.util.Date objects.",
            "LocalDate provides clean, bug-free comparison (isBefore, isAfter, plusMonths, ChronoUnit.DAYS.between)."
          ],
          how: [
            "Use LocalDate for startDate and endDate in Member and Coach domain entities.",
            "Compute expiration and due-soon status with LocalDate.now() comparisons.",
            "Format dates only at UI display or SQL boundary."
          ],
          files: ["memberData.java", "Member.java", "AfterLoginController.java"]
        }
      },
      {
        id: "YAGNI-01", title: "YAGNI — Remove Dead Code, Boilerplate & Legacy Imports", priority: "P2",
        desc: "Delete commented-out code blocks, NetBeans license headers, and com.mysql.jdbc.* imports.",
        guidance: {
          what: [
            "Controllers contain dead commented-out blocks, auto-generated NetBeans comments, and legacy MySQL-specific imports.",
            "Dead code adds noise; git history preserves anything removed."
          ],
          how: [
            "Remove /* To change this license header */ and @author ASUS comments.",
            "Replace com.mysql.jdbc.Connection / Statement with standard java.sql.* interfaces.",
            "Delete unused imports, unused fields, and unreachable code paths."
          ],
          files: ["All files in gym3/controller/", "All files in gym3/model/"]
        }
      },
      {
        id: "LOD-01", title: "Law of Demeter — Eliminate Train Wrecks", priority: "P2",
        desc: "Replace chained calls across multiple objects with direct delegate methods.",
        guidance: {
          what: [
            "Expressions like table.getSelectionModel().getSelectedItem().getMemberid() couple controllers to internal structures.",
            "A method should only talk to its immediate collaborators."
          ],
          how: [
            "Extract helper methods such as Optional<Member> getSelectedMember() inside the controller or view helper.",
            "Add behavior methods directly on domain objects (member.isExpired(), member.daysRemaining()) instead of pulling fields out externally.",
            "Verify no multi-dot chains cross layer boundaries."
          ],
          files: ["AfterLoginController.java", "Member.java", "Coach.java"]
        }
      },
      {
        id: "SOC-01", title: "SoC — Verify Zero-SQL / Zero-SMTP in Controllers", priority: "P0",
        desc: "Verify all presentation classes contain zero SQL queries, SMTP transport code, or Jasper I/O.",
        guidance: {
          what: [
            "Separation of Concerns ensures UI changes never break SQL and SQL changes never require opening FXML controllers.",
            "Run a final audit check once controller decomposition tasks are finished."
          ],
          how: [
            "Search src/main/java/gym3/controller for SELECT, INSERT, UPDATE, DELETE, DriverManager, javax.mail, net.sf.jasperreports.",
            "Confirm zero matches across all 8 controller files.",
            "Document the verification output in Docs/Refactoring_Report.md."
          ],
          files: ["All files in gym3/controller/", "Docs/Refactoring_Report.md"]
        }
      },
      {
        id: "PRAG-RES-01", title: "Pragmatic — Try-with-Resources for All JDBC Objects", priority: "P0",
        desc: "Prevent connection and cursor leaks by wrapping Connection, PreparedStatement, and ResultSet in try-with-resources.",
        guidance: {
          what: [
            "Unclosed ResultSet, Statement, or Connection objects leak database cursors under load or when exceptions occur.",
            "Java try-with-resources guarantees deterministic closing in reverse declaration order."
          ],
          how: [
            "Use try (Connection conn = dbManager.getConnection(); PreparedStatement ps = conn.prepareStatement(sql)) { ... }.",
            "Nest try (ResultSet rs = ps.executeQuery()) inside.",
            "Eliminate manual conn.close() calls placed only on happy paths."
          ],
          files: ["JdbcHelper.java", "MySQLUserRepository.java", "MySQLMemberRepository.java", "MySQLCoachRepository.java"]
        }
      },
      {
        id: "PRAG-IMM-01", title: "Pragmatic — Prefer Immutability in DTOs & Value Objects", priority: "P1",
        desc: "Make value objects (EmailAddress, Money, Credentials) and DTOs immutable with final fields.",
        guidance: {
          what: [
            "Mutable shared objects cause subtle state bugs when passed between controllers, services, and event listeners.",
            "Immutable value objects enforce self-validation at construction time."
          ],
          how: [
            "Declare fields private final on DTOs and Value Objects (EmailAddress, PaymentReceipt).",
            "Validate invariants inside constructors (new EmailAddress(raw) validates format once).",
            "Return unmodifiable lists (List.copyOf) from query methods."
          ],
          files: ["model/vo/EmailAddress.java", "model/vo/Money.java", "dto/MemberDisplayDTO.java"]
        }
      },
      {
        id: "PRAG-CONFIG-01", title: "Pragmatic — Externalize Magic Strings into Enums & Constants", priority: "P1",
        desc: "Replace raw strings ('Paid', 'Due', 'Active', 'Morning') with strongly typed Java enums.",
        guidance: {
          what: [
            "Comparing status.equals('Paid') or gender.equals('Male') across files invites silent typo bugs.",
            "Enums provide compile-time safety and clear domain vocabulary."
          ],
          how: [
            "Create enum MemberStatus { PAID, DUE }, enum CoachStatus { ACTIVE, INACTIVE }, enum Schedule { MORNING, EVENING, WEEKEND }.",
            "Provide fromDbValue(String) and toDbValue() mapping methods for SQL compatibility.",
            "Replace raw string literals throughout models, repositories, and controllers."
          ],
          files: ["model/enums/MemberStatus.java", "model/enums/CoachStatus.java", "model/enums/Schedule.java", "AfterLoginController.java"]
        }
      },
      {
        id: "PRAG-ERROR-01", title: "Pragmatic — Fail-Fast & Structured Exception Handling", priority: "P1",
        desc: "Replace swallowed exceptions and System.out.println with typed exceptions and SLF4J logging.",
        guidance: {
          what: [
            "Empty catch blocks and printStackTrace() hide database failures and mislead users.",
            "Fail fast on invalid inputs at service boundaries and log unexpected infrastructure faults cleanly."
          ],
          how: [
            "Create domain exceptions: ValidationException, AuthenticationException, EntityNotFoundException, DatabaseException.",
            "Validate arguments early at method entry (guard clauses / early returns).",
            "Log exceptions with SLF4J logger.error(...) and show concise messages via DialogHelper."
          ],
          files: ["exception/DatabaseException.java", "exception/ValidationException.java", "exception/AuthenticationException.java", "All service files"]
        }
      }
    ]
  }
];
