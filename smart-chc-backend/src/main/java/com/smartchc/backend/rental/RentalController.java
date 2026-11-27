package com.smartchc.backend.rental;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@RestController @RequestMapping("/api")
public class RentalController {
    private final JdbcTemplate db;
    public RentalController(JdbcTemplate db) { this.db=db; }

    @PostMapping("/rental-requests") @ResponseStatus(HttpStatus.CREATED) @Transactional
    public RentalRequestView request(@Valid @RequestBody RentalRequestBody b,Authentication a) {
        UUID renter=userId(a), id=UUID.randomUUID();
        Map<String,Object> e=db.queryForMap("SELECT owner_user_id,rate_amount,status FROM equipment_listings WHERE id=?",b.equipmentId());
        if(!"ACTIVE".equals(e.get("status"))) throw conflict("Listing is not active");
        if(renter.equals(e.get("owner_user_id"))) throw conflict("You cannot rent your own equipment");
        if(b.endDate().isBefore(b.startDate())) throw conflict("End date must be on or after start date");
        ensureAvailable(b.equipmentId(),b.startDate(),b.endDate(),null);
        BigDecimal rate=(BigDecimal)e.get("rate_amount"), total=rate.multiply(BigDecimal.valueOf(java.time.temporal.ChronoUnit.DAYS.between(b.startDate(),b.endDate())+1));
        db.update("INSERT INTO rental_requests(id,equipment_id,renter_user_id,start_date,end_date,message,quoted_rate,quoted_total) VALUES(?,?,?,?,?,?,?,?)",id,b.equipmentId(),renter,b.startDate(),b.endDate(),b.message(),rate,total);
        notify((UUID)e.get("owner_user_id"),"RENTAL_REQUEST","New rental request","A farmer requested your equipment.","rental_request",id);
        return requestView(id);
    }
    @GetMapping("/rental-requests/mine") public List<RentalRequestView> myRequests(Authentication a) { UUID uid=userId(a); return requestViews("rr.renter_user_id=?",uid); }
    @GetMapping("/owner/rental-requests") public List<RentalRequestView> ownerRequests(Authentication a) { UUID uid=userId(a); return requestViews("e.owner_user_id=?",uid); }

    @PostMapping("/rental-requests/{id}/approve") @Transactional
    public RentalView approve(@PathVariable UUID id,@RequestBody(required=false) Decision b,Authentication a) {
        Map<String,Object> r=db.queryForMap("SELECT * FROM rental_requests WHERE id=? FOR UPDATE",id);
        UUID owner=userId(a), equipment=(UUID)r.get("equipment_id");
        db.queryForObject("SELECT id FROM equipment_listings WHERE id=? FOR UPDATE",UUID.class,equipment);
        assertOwner(equipment,owner); if(!"PENDING".equals(r.get("status"))) throw conflict("Request is no longer pending");
        LocalDate start=((java.sql.Date)r.get("start_date")).toLocalDate(), end=((java.sql.Date)r.get("end_date")).toLocalDate(); ensureAvailable(equipment,start,end,null);
        UUID rental=UUID.randomUUID();
        db.update("UPDATE rental_requests SET status='APPROVED',responded_by=?,responded_at=now(),decision_note=?,updated_at=now() WHERE id=?",owner,note(b),id);
        db.update("INSERT INTO rentals(id,request_id,equipment_id,owner_user_id,renter_user_id,start_date,planned_end_date,agreed_rate,agreed_total,currency) VALUES(?,?,?,?,?,?,?,?,?,?)",rental,id,equipment,owner,r.get("renter_user_id"),start,end,r.get("quoted_rate"),r.get("quoted_total"),r.get("currency"));
        notify((UUID)r.get("renter_user_id"),"REQUEST_APPROVED","Rental request approved","The owner approved your rental request.","rental",rental);
        return rentalView(rental);
    }
    @PostMapping("/rental-requests/{id}/reject") @Transactional
    public RentalRequestView reject(@PathVariable UUID id,@RequestBody(required=false) Decision b,Authentication a) {
        Map<String,Object> r=db.queryForMap("SELECT rr.*,e.owner_user_id FROM rental_requests rr JOIN equipment_listings e ON e.id=rr.equipment_id WHERE rr.id=? FOR UPDATE OF rr",id);
        UUID uid=userId(a); if(!uid.equals(r.get("owner_user_id"))) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        if(!"PENDING".equals(r.get("status"))) throw conflict("Request is no longer pending");
        db.update("UPDATE rental_requests SET status='REJECTED',responded_by=?,responded_at=now(),decision_note=?,updated_at=now() WHERE id=?",uid,note(b),id); notify((UUID)r.get("renter_user_id"),"REQUEST_REJECTED","Rental request declined",note(b)==null?"The owner declined your request.":note(b),"rental_request",id); return requestView(id);
    }
    @PostMapping("/rental-requests/{id}/cancel") @Transactional
    public RentalRequestView cancelRequest(@PathVariable UUID id,Authentication a) {
        UUID uid=userId(a); Map<String,Object> r=db.queryForMap("SELECT rr.*,e.owner_user_id FROM rental_requests rr JOIN equipment_listings e ON e.id=rr.equipment_id WHERE rr.id=? FOR UPDATE OF rr",id);
        if(!uid.equals(r.get("renter_user_id"))) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        if(!"PENDING".equals(r.get("status"))) throw conflict("Only pending requests can be cancelled");
        db.update("UPDATE rental_requests SET status='CANCELLED',updated_at=now() WHERE id=?",id); notify((UUID)r.get("owner_user_id"),"REQUEST_CANCELLED","Request cancelled","The renter cancelled their request.","rental_request",id); return requestView(id);
    }
    @PostMapping("/rentals/{id}/handover") @Transactional
    public RentalView handover(@PathVariable UUID id,@Valid @RequestBody ConditionBody b,Authentication a) {
        Map<String,Object> r=participantRental(id,userId(a)); if(!"SCHEDULED".equals(r.get("status"))) throw conflict("Only scheduled rentals can be handed over");
        db.update("INSERT INTO rental_condition_records(rental_id,record_type,recorded_by,condition_notes,meter_reading,fuel_level_percent) VALUES(?,'HANDOVER',?,?,?,?)",id,userId(a),b.notes(),b.meterReading(),b.fuelLevelPercent());
        db.update("UPDATE rentals SET status='ACTIVE',updated_at=now() WHERE id=?",id); return rentalView(id);
    }
    @PostMapping("/rentals/{id}/return") @Transactional
    public RentalView returnEquipment(@PathVariable UUID id,@Valid @RequestBody ConditionBody b,Authentication a) {
        Map<String,Object> r=participantRental(id,userId(a)); if(!"ACTIVE".equals(r.get("status"))) throw conflict("Only active rentals can be returned");
        db.update("INSERT INTO rental_condition_records(rental_id,record_type,recorded_by,condition_notes,meter_reading,fuel_level_percent) VALUES(?,'RETURN',?,?,?,?)",id,userId(a),b.notes(),b.meterReading(),b.fuelLevelPercent());
        db.update("UPDATE rentals SET status='COMPLETED',actual_returned_at=now(),completed_at=now(),updated_at=now() WHERE id=?",id); return rentalView(id);
    }
    @GetMapping("/rentals/mine") public List<RentalView> rentals(Authentication a) { UUID uid=userId(a); return db.query(RentalView.SQL+" WHERE r.renter_user_id=? OR r.owner_user_id=? ORDER BY r.created_at DESC",RentalView.MAPPER,uid,uid); }
    @GetMapping("/rentals/{id}") public RentalView rental(@PathVariable UUID id,Authentication a) { participantRental(id,userId(a)); return rentalView(id); }
    @GetMapping("/rentals/{id}/extensions") public List<ExtensionView> extensions(@PathVariable UUID id,Authentication a) { participantRental(id,userId(a)); return db.query("SELECT id,old_end_date,requested_end_date,status,requested_at,decided_at,decision_note,additional_amount FROM rental_extensions WHERE rental_id=? ORDER BY requested_at",(rs,n)->new ExtensionView(rs.getObject("id",UUID.class),rs.getObject("old_end_date",LocalDate.class),rs.getObject("requested_end_date",LocalDate.class),rs.getString("status"),rs.getTimestamp("requested_at").toInstant(),rs.getTimestamp("decided_at")==null?null:rs.getTimestamp("decided_at").toInstant(),rs.getString("decision_note"),rs.getBigDecimal("additional_amount")),id); }
    @GetMapping("/rentals/{id}/condition-records") public List<ConditionView> conditions(@PathVariable UUID id,Authentication a) { participantRental(id,userId(a)); return db.query("SELECT cr.record_type,cr.recorded_at,cr.condition_notes,cr.meter_reading,cr.fuel_level_percent,cr.acknowledged_at,p.display_name AS recorder_name FROM rental_condition_records cr JOIN farmer_profiles p ON p.user_id=cr.recorded_by WHERE cr.rental_id=? ORDER BY cr.recorded_at",(rs,n)->new ConditionView(rs.getString("record_type"),rs.getTimestamp("recorded_at").toInstant(),rs.getString("condition_notes"),rs.getBigDecimal("meter_reading"),(Short)rs.getObject("fuel_level_percent"),rs.getTimestamp("acknowledged_at")!=null,rs.getString("recorder_name")),id); }
    @PostMapping("/rentals/{id}/cancel") @Transactional
    public RentalView cancel(@PathVariable UUID id,@RequestBody(required=false) Decision b,Authentication a) {
        UUID uid=userId(a); Map<String,Object> r=participantRental(id,uid); String status=(String)r.get("status");
        if(!"SCHEDULED".equals(status)) throw conflict("Only upcoming rentals can be cancelled; active rentals must be returned");
        db.update("UPDATE rentals SET status='CANCELLED',cancellation_reason=?,updated_at=now() WHERE id=?",note(b),id);
        db.update("UPDATE rental_requests SET status='CANCELLED',updated_at=now() WHERE id=?",r.get("request_id")); return rentalView(id);
    }

    @PostMapping("/rentals/{id}/extensions") @ResponseStatus(HttpStatus.CREATED) @Transactional
    public ExtensionView extension(@PathVariable UUID id,@Valid @RequestBody ExtensionBody b,Authentication a) {
        UUID uid=userId(a); Map<String,Object> r=participantRental(id,uid);
        if(!uid.equals(r.get("renter_user_id")) || !"ACTIVE".equals(r.get("status"))) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Only the renter of an active rental can request an extension");
        LocalDate old=((java.sql.Date)r.get("planned_end_date")).toLocalDate(); if(!b.requestedEndDate().isAfter(old)) throw conflict("Requested end date must extend the current end date");
        ensureAvailable((UUID)r.get("equipment_id"),old.plusDays(1),b.requestedEndDate(),id);
        UUID ext=UUID.randomUUID(); db.update("INSERT INTO rental_extensions(id,rental_id,requested_by,old_end_date,requested_end_date) VALUES(?,?,?,?,?)",ext,id,uid,old,b.requestedEndDate()); notify((UUID)r.get("owner_user_id"),"EXTENSION_REQUEST","Extension requested","The renter requested more time.","rental",id); return extensionView(ext);
    }
    @PostMapping("/rentals/{id}/extensions/{extensionId}/decision") @Transactional
    public ExtensionView decideExtension(@PathVariable UUID id,@PathVariable UUID extensionId,@Valid @RequestBody DecisionBody b,Authentication a) {
        Map<String,Object> r=db.queryForMap("SELECT * FROM rentals WHERE id=? FOR UPDATE",id); UUID owner=userId(a),eq=(UUID)r.get("equipment_id");
        db.queryForObject("SELECT id FROM equipment_listings WHERE id=? FOR UPDATE",UUID.class,eq); if(!owner.equals(r.get("owner_user_id"))) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        if(!"ACTIVE".equals(r.get("status"))) throw conflict("Extensions can only be decided for active rentals");
        Map<String,Object> x=db.queryForMap("SELECT * FROM rental_extensions WHERE id=? AND rental_id=? FOR UPDATE",extensionId,id); if(!"PENDING".equals(x.get("status"))) throw conflict("Extension already decided");
        if(b.approve()) { LocalDate newEnd=((java.sql.Date)x.get("requested_end_date")).toLocalDate(); ensureAvailable(eq,((java.sql.Date)r.get("planned_end_date")).toLocalDate().plusDays(1),newEnd,id); BigDecimal add=((BigDecimal)r.get("agreed_rate")).multiply(BigDecimal.valueOf(java.time.temporal.ChronoUnit.DAYS.between(((java.sql.Date)r.get("planned_end_date")).toLocalDate(),newEnd))); db.update("UPDATE rentals SET planned_end_date=?,agreed_total=agreed_total+?,updated_at=now() WHERE id=?",newEnd,add,id); db.update("UPDATE rental_extensions SET status='APPROVED',decided_by=?,decided_at=now(),decision_note=?,additional_amount=? WHERE id=?",owner,b.note(),add,extensionId); }
        else db.update("UPDATE rental_extensions SET status='REJECTED',decided_by=?,decided_at=now(),decision_note=? WHERE id=?",owner,b.note(),extensionId);
        notify((UUID)r.get("renter_user_id"),b.approve()?"EXTENSION_APPROVED":"EXTENSION_REJECTED",b.approve()?"Extension approved":"Extension rejected",b.note()==null?"Your extension request was decided.":b.note(),"rental",id);
         return extensionView(extensionId);
    }

    private void ensureAvailable(UUID equipment,LocalDate start,LocalDate end,UUID exceptRental) {
        Integer blocked=db.queryForObject("SELECT count(*) FROM equipment_blocked_periods WHERE equipment_id=? AND start_date<=? AND end_date>=?",Integer.class,equipment,end,start);
        if(blocked!=null&&blocked>0) throw conflict("Equipment is blocked for part of these dates");
        Integer overlap=db.queryForObject("SELECT count(*) FROM rentals WHERE equipment_id=? AND status IN ('SCHEDULED','ACTIVE') AND start_date<=? AND planned_end_date>=? AND (CAST(? AS uuid) IS NULL OR id<>CAST(? AS uuid))",Integer.class,equipment,end,start,exceptRental,exceptRental);
        if(overlap!=null&&overlap>0) throw conflict("Equipment is already booked for part of these dates");
    }
    private UUID userId(Authentication a) { return db.queryForObject("SELECT id FROM users WHERE email=?",UUID.class,a.getName()); }
    private void notify(UUID user,String type,String title,String body,String resourceType,UUID resourceId) { db.update("INSERT INTO notifications(user_id,type,title,body,resource_type,resource_id) VALUES(?,?,?,?,?,?)",user,type,title,body,resourceType,resourceId); }
    private static final String REQUEST_SELECT="SELECT rr.id,rr.equipment_id,e.title AS equipment_title,p.display_name AS requester_name,rr.start_date,rr.end_date,rr.status,rr.message,rr.quoted_rate,rr.quoted_total,rr.currency,rr.created_at FROM rental_requests rr JOIN equipment_listings e ON e.id=rr.equipment_id JOIN farmer_profiles p ON p.user_id=rr.renter_user_id";
    private RentalRequestView requestView(UUID id) { return db.queryForObject(REQUEST_SELECT+" WHERE rr.id=?",RentalRequestView.MAPPER,id); }
    private List<RentalRequestView> requestViews(String trustedPredicate,Object value) { return db.query(REQUEST_SELECT+" WHERE "+trustedPredicate+" ORDER BY rr.created_at DESC",RentalRequestView.MAPPER,value); }
    private ExtensionView extensionView(UUID id) { return db.queryForObject("SELECT id,old_end_date,requested_end_date,status,requested_at,decided_at,decision_note,additional_amount FROM rental_extensions WHERE id=?",ExtensionView.MAPPER,id); }
    private RentalView rentalView(UUID id) { return db.queryForObject(RentalView.SQL+" WHERE r.id=?",RentalView.MAPPER,id); }
    private void assertOwner(UUID equipment,UUID owner) { if(db.queryForObject("SELECT count(*) FROM equipment_listings WHERE id=? AND owner_user_id=?",Integer.class,equipment,owner)==0) throw new ResponseStatusException(HttpStatus.FORBIDDEN); }
    private Map<String,Object> participantRental(UUID id,UUID uid) { Map<String,Object> r=db.queryForMap("SELECT * FROM rentals WHERE id=?",id); if(!uid.equals(r.get("owner_user_id"))&&!uid.equals(r.get("renter_user_id"))) throw new ResponseStatusException(HttpStatus.FORBIDDEN); return r; }
    private ResponseStatusException conflict(String s) { return new ResponseStatusException(HttpStatus.CONFLICT,s); }
    private String note(Decision d) { return d==null?null:d.note(); }
    public record RentalRequestBody(@NotNull UUID equipmentId,@NotNull @jakarta.validation.constraints.FutureOrPresent LocalDate startDate,@NotNull LocalDate endDate,@Size(max=2000) String message) {}
    public record Decision(String note) {}
    public record ExtensionBody(@NotNull LocalDate requestedEndDate) {}
    public record DecisionBody(boolean approve,String note) {}
    public record ConditionBody(@Size(max=4000) String notes,@PositiveOrZero BigDecimal meterReading,@Min(0) @Max(100) Short fuelLevelPercent) {}
    public record RentalRequestView(UUID id,UUID equipmentId,String equipmentTitle,String requesterName,LocalDate startDate,LocalDate endDate,String status,String message,BigDecimal quotedRate,BigDecimal quotedTotal,String currency,java.time.Instant createdAt) {
        static final org.springframework.jdbc.core.RowMapper<RentalRequestView> MAPPER=(rs,n)->new RentalRequestView(rs.getObject("id",UUID.class),rs.getObject("equipment_id",UUID.class),rs.getString("equipment_title"),rs.getString("requester_name"),rs.getObject("start_date",LocalDate.class),rs.getObject("end_date",LocalDate.class),rs.getString("status"),rs.getString("message"),rs.getBigDecimal("quoted_rate"),rs.getBigDecimal("quoted_total"),rs.getString("currency"),rs.getTimestamp("created_at").toInstant());
    }
    public record RentalView(UUID id,UUID equipmentId,String equipmentTitle,String ownerName,String renterName,LocalDate startDate,LocalDate plannedEndDate,java.time.Instant actualReturnedAt,String status,BigDecimal agreedRate,BigDecimal agreedTotal,String currency,boolean overdue,java.time.Instant completedAt,String cancellationReason) {
        static final String SQL="SELECT r.id,r.equipment_id,e.title AS equipment_title,po.display_name AS owner_name,pr.display_name AS renter_name,r.start_date,r.planned_end_date,r.actual_returned_at,r.status,r.agreed_rate,r.agreed_total,r.currency,(r.status='ACTIVE' AND r.planned_end_date<CURRENT_DATE) AS overdue,r.completed_at,r.cancellation_reason FROM rentals r JOIN equipment_listings e ON e.id=r.equipment_id JOIN farmer_profiles po ON po.user_id=r.owner_user_id JOIN farmer_profiles pr ON pr.user_id=r.renter_user_id";
        static final org.springframework.jdbc.core.RowMapper<RentalView> MAPPER=(rs,n)->new RentalView(rs.getObject("id",UUID.class),rs.getObject("equipment_id",UUID.class),rs.getString("equipment_title"),rs.getString("owner_name"),rs.getString("renter_name"),rs.getObject("start_date",LocalDate.class),rs.getObject("planned_end_date",LocalDate.class),rs.getTimestamp("actual_returned_at")==null?null:rs.getTimestamp("actual_returned_at").toInstant(),rs.getString("status"),rs.getBigDecimal("agreed_rate"),rs.getBigDecimal("agreed_total"),rs.getString("currency"),rs.getBoolean("overdue"),rs.getTimestamp("completed_at")==null?null:rs.getTimestamp("completed_at").toInstant(),rs.getString("cancellation_reason"));
    }
    public record ExtensionView(UUID id,LocalDate oldEndDate,LocalDate requestedEndDate,String status,java.time.Instant requestedAt,java.time.Instant decidedAt,String decisionNote,BigDecimal additionalAmount) {
        static final org.springframework.jdbc.core.RowMapper<ExtensionView> MAPPER=(rs,n)->new ExtensionView(rs.getObject("id",UUID.class),rs.getObject("old_end_date",LocalDate.class),rs.getObject("requested_end_date",LocalDate.class),rs.getString("status"),rs.getTimestamp("requested_at").toInstant(),rs.getTimestamp("decided_at")==null?null:rs.getTimestamp("decided_at").toInstant(),rs.getString("decision_note"),rs.getBigDecimal("additional_amount"));
    }
    public record ConditionView(String recordType,java.time.Instant recordedAt,String conditionNotes,BigDecimal meterReading,Short fuelLevelPercent,boolean acknowledged,String recorderName) {}
}


