describe('directive: draganddroplist', function () {
    var compile, directive, httpBackend, rootScope, scope, templateCache, window, MockedUser;

    var initializeVariables = function () {
        inject(function ($q, $compile, $httpBackend, $rootScope, $templateCache, $window) {
            compile = $compile;
            httpBackend = $httpBackend;
            rootScope = $rootScope;
            templateCache = $templateCache;
            window = $window;
            MockedUser = new mockUser($q);
        });
    };

    var initializeDirective = function () {
        inject(function () {
            scope = rootScope.$new();

            var element = '<draganddroplist';
            var directiveProperties = {
                dragging: "",
                scopeValue: "",
                listeners: "",
                edit: "",
                toString: "",
                itemView: "",
                sortLabel: "",
                sortColumn: "",
                sortAction: "",
                sortActionSort: "",
                sortMethod: "",
                textFilter: "",
                selectedFilter: "",
                textFilterValue: "",
                passiveFilter: "",
                isEditable: ""
            };

            angular.forEach(directiveProperties, function(value, key) {
                element += " " + key + "=\"" + value + "\"";
            });

            element += '></draganddroplist>';

            httpBackend.whenGET('views/directives/dragAndDropList.html').respond('<div></div>');

            directive = compile(element)(scope);

            scope.$digest();
        });
    };

    beforeEach(function() {
        module('core');
        module('vireo');
        module("mock.user", function ($provide) {
            var User = function () {
                return MockedUser;
            };
            $provide.value("User", User);
        });
        module("mock.userService");

        installPromiseMatchers();
        initializeVariables();
    });

    describe('Does the directive compile', function () {
        it('should be defined', function () {
            initializeDirective();
            expect(directive).toBeDefined();
        });
    });

    describe('Keyboard alternatives to dragging', function () {
        var isolate, listeners, timeout;

        var compileList = function (attributes) {
            inject(function ($timeout) {
                timeout = $timeout;
                scope = rootScope.$new();

                listeners = {
                    canReorder: function () {
                        return true;
                    },
                    canRemove: function () {
                        return true;
                    },
                    moveItem: jasmine.createSpy('moveItem').and.callFake(function (list, from, to) {
                        list.splice(to, 0, list.splice(from, 1)[0]);
                        return {
                            then: function (callback) {
                                callback(true);
                            }
                        };
                    }),
                    removeAt: jasmine.createSpy('removeAt')
                };

                scope.listeners = listeners;
                scope.items = [{ name: 'alpha' }, { name: 'beta' }, { name: 'gamma' }];

                httpBackend.whenGET('views/directives/dragAndDropList.html').respond('<div></div>');

                directive = compile('<draganddroplist scope-value="items" listeners="listeners" properties=\'["name"]\' ' + (attributes || '') + '></draganddroplist>')(scope);

                scope.$digest();
                try {
                    httpBackend.flush();
                } catch (alreadyCached) {
                    // A second list in one test reuses the cached template.
                }

                isolate = directive.isolateScope();
            });
        };

        it('should report what the list supports', function () {
            compileList();

            expect(isolate.canReorder()).toBe(true);
            expect(isolate.canRemove()).toBe(true);

            listeners.canReorder = function () {
                return false;
            };
            listeners.canRemove = function () {
                return false;
            };

            expect(isolate.canReorder()).toBe(false);
            expect(isolate.canRemove()).toBe(false);
        });

        it('should report no support when the listeners are missing', function () {
            compileList();
            isolate.listeners = undefined;

            expect(isolate.canReorder()).toBe(false);
            expect(isolate.canRemove()).toBe(false);
        });

        it('should not offer removal when the list opts out', function () {
            compileList('allow-remove="false"');

            expect(isolate.canRemove()).toBe(false);
            expect(isolate.canReorder()).toBe(true);
        });

        it('moveUp and moveDown should hand the neighbouring position to the listeners', function () {
            compileList();

            isolate.moveUp(1);
            expect(listeners.moveItem).toHaveBeenCalledWith(isolate.scopeValue, 1, 0);

            isolate.moveDown(0);
            expect(listeners.moveItem).toHaveBeenCalledWith(isolate.scopeValue, 0, 1);
        });

        it('should announce where the item moved to', function () {
            compileList();

            isolate.moveDown(0);

            expect(isolate.announcement).toEqual('Moved alpha to position 2 of 3.');
        });

        it('should announce when the server refuses the move', function () {
            compileList();
            listeners.moveItem.and.returnValue({
                then: function (callback) {
                    callback(false);
                }
            });

            isolate.moveDown(0);

            expect(isolate.announcement).toEqual('Could not move alpha.');
        });

        it('should keep the focus on the moved item, falling back to its other button', function () {
            compileList();

            // beta moves to the top, where its up button is disabled.
            var fixture = angular.element(
                '<div>' +
                '<button id="' + isolate.controlId('up', 0) + '" disabled>up</button>' +
                '<button id="' + isolate.controlId('down', 0) + '">down</button>' +
                '</div>');
            angular.element(document.body).append(fixture);

            isolate.moveUp(1);
            timeout.flush();

            expect(document.activeElement.id).toEqual(isolate.controlId('down', 0));

            fixture.remove();
        });

        it('should give each list its own control ids', function () {
            compileList();
            var first = isolate;
            compileList();

            expect(first.controlId('up', 0)).not.toEqual(isolate.controlId('up', 0));
        });

        it('isFiltered should report when a filter hides some items', function () {
            compileList();

            expect(isolate.isFiltered()).toBe(false);

            isolate.textFilterValue = { name: 'beta' };

            expect(isolate.isFiltered()).toBe(true);
        });

        it('removeListItem should hand the position to the listeners', function () {
            compileList();

            isolate.removeListItem(1);

            expect(listeners.removeAt).toHaveBeenCalledWith(1);
        });

        it('should not name a control function after one the as-sortable list scope defines', function () {
            compileList();

            // The controls render inside the as-sortable list, whose scope sits between them
            // and this directive, so a shared name would call the sortable's function instead.
            // Names ng-sortable puts on its scopes (node_modules/ng-sortable/dist/ng-sortable.js).
            var sortableScopeNames = ['accept', 'callbacks', 'element', 'index', 'insertItem', 'isDisabled', 'isEmpty',
                'itemData', 'itemScope', 'modelValue', 'options', 'removeItem', 'sortableScope', 'type'];

            var controlFunctions = ['canReorder', 'canRemove', 'moveUp', 'moveDown', 'removeListItem', 'itemLabel', 'isFiltered', 'controlId'];
            angular.forEach(controlFunctions, function (name) {
                expect(angular.isFunction(isolate[name])).toBe(true);
                expect(sortableScopeNames).not.toContain(name);
            });
        });

        it('itemLabel should name the item from its displayed properties', function () {
            compileList();

            expect(isolate.itemLabel(isolate.scopeValue[0])).toEqual('alpha');
        });

        it('itemLabel should fall back to the name of the item', function () {
            compileList();
            isolate.properties = ['System', 'Name'];

            expect(isolate.itemLabel({ name: 'Indefinite' })).toEqual('Indefinite');
        });
    });
});
